/**
 * evaluationService.js
 * 
 * Service untuk evaluasi kualitas respons RAG berdasarkan:
 * - Faithfulness: Apakah jawaban didukung oleh sumber
 * - Relevance: Seberapa relevan jawaban dengan pertanyaan
 * - Coverage: Berapa banyak chunk sumber yang digunakan
 * - Consistency: Konsistensi antar bagian jawaban
 * 
 * Menggunakan cosine similarity dan analisis overlap teks
 */

const { VertexAI } = require('@google-cloud/vertexai');
const db = require('../firestore');

class EvaluationService {
  constructor() {
    this.vertexAI = new VertexAI({
      project: process.env.GCP_PROJECT_ID,
      location: process.env.GCP_LOCATION || 'us-central1'
    });
  }

  /**
   * Hitung cosine similarity antara dua teks
   * Menggunakan embedding dari Vertex AI
   */
  async calculateCosineSimilarity(text1, text2) {
    try {
      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'text-embedding-004'
      });

      // Generate embeddings untuk kedua teks
      const [embedding1Response, embedding2Response] = await Promise.all([
        model.embedContent({ content: [{ role: 'user', parts: [{ text: text1 }] }] }),
        model.embedContent({ content: [{ role: 'user', parts: [{ text: text2 }] }] })
      ]);

      const embedding1 = embedding1Response.embeddings[0].values;
      const embedding2 = embedding2Response.embeddings[0].values;

      // Hitung cosine similarity
      let dotProduct = 0;
      let magnitude1 = 0;
      let magnitude2 = 0;

      for (let i = 0; i < embedding1.length; i++) {
        dotProduct += embedding1[i] * embedding2[i];
        magnitude1 += embedding1[i] * embedding1[i];
        magnitude2 += embedding2[i] * embedding2[i];
      }

      magnitude1 = Math.sqrt(magnitude1);
      magnitude2 = Math.sqrt(magnitude2);

      return dotProduct / (magnitude1 * magnitude2);
    } catch (error) {
      console.error('Error calculating cosine similarity:', error);
      return 0;
    }
  }

  /**
   * Evaluasi faithfulness: apakah jawaban didukung oleh sumber
   * Menggunakan LLM untuk verifikasi klaim
   */
  async evaluateFaithfulness(answer, sourceChunks) {
    try {
      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'gemini-1.5-flash-002'
      });

      const sourcesText = sourceChunks.map((chunk, idx) => 
        `[Source ${idx + 1}]: ${chunk}`
      ).join('\n\n');

      const prompt = `You are an evaluation system. Assess if the ANSWER is faithful to the SOURCE DOCUMENTS.

SOURCE DOCUMENTS:
${sourcesText}

ANSWER:
${answer}

Rate the faithfulness from 0.0 to 1.0 where:
- 1.0 = All claims in the answer are directly supported by sources
- 0.5 = Some claims are supported, some are inferred
- 0.0 = Answer contradicts sources or has unsupported claims

Respond with ONLY a JSON object:
{
  "faithfulness_score": <number between 0 and 1>,
  "reasoning": "<brief explanation>",
  "unsupported_claims": ["<list of claims not found in sources>"]
}`;

      const result = await model.generateContent(prompt);
      const response = result.response.text();
      
      // Parse JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      return {
        faithfulness_score: 0.5,
        reasoning: "Unable to parse evaluation",
        unsupported_claims: []
      };
    } catch (error) {
      console.error('Error evaluating faithfulness:', error);
      return {
        faithfulness_score: 0,
        reasoning: "Evaluation error",
        unsupported_claims: []
      };
    }
  }

  /**
   * Evaluasi relevance: seberapa relevan jawaban dengan pertanyaan
   */
  async evaluateRelevance(question, answer) {
    try {
      const similarity = await this.calculateCosineSimilarity(question, answer);
      
      // Konversi similarity ke relevance score (0-1)
      // Cosine similarity sudah dalam range -1 to 1, normalize ke 0-1
      const relevanceScore = (similarity + 1) / 2;

      return {
        relevance_score: relevanceScore,
        reasoning: relevanceScore > 0.7 
          ? "Answer is highly relevant to the question"
          : relevanceScore > 0.4
          ? "Answer is moderately relevant"
          : "Answer has low relevance to the question"
      };
    } catch (error) {
      console.error('Error evaluating relevance:', error);
      return {
        relevance_score: 0,
        reasoning: "Evaluation error"
      };
    }
  }

  /**
   * Evaluasi coverage: berapa banyak chunk sumber yang digunakan
   */
  evaluateCoverage(answer, sourceChunks) {
    let usedChunks = 0;
    
    // Hitung berapa chunk yang memiliki overlap dengan jawaban
    for (const chunk of sourceChunks) {
      // Ambil kata-kata penting dari chunk (>3 karakter)
      const chunkWords = chunk.toLowerCase()
        .split(/\s+/)
        .filter(word => word.length > 3);
      
      // Cek apakah ada kata dari chunk yang muncul di jawaban
      const answerLower = answer.toLowerCase();
      const hasOverlap = chunkWords.some(word => answerLower.includes(word));
      
      if (hasOverlap) {
        usedChunks++;
      }
    }

    const coverageScore = sourceChunks.length > 0 
      ? usedChunks / sourceChunks.length 
      : 0;

    return {
      coverage_score: coverageScore,
      used_chunks: usedChunks,
      total_chunks: sourceChunks.length,
      reasoning: `Used ${usedChunks} out of ${sourceChunks.length} source chunks`
    };
  }

  /**
   * Evaluasi lengkap untuk satu respons RAG
   */
  async evaluateResponse(question, answer, sourceChunks) {
    try {
      console.log('Starting comprehensive evaluation...');

      // Jalankan semua evaluasi secara parallel
      const [faithfulnessResult, relevanceResult, coverageResult] = await Promise.all([
        this.evaluateFaithfulness(answer, sourceChunks),
        this.evaluateRelevance(question, answer),
        Promise.resolve(this.evaluateCoverage(answer, sourceChunks))
      ]);

      // Hitung overall score (weighted average)
      const overallScore = (
        faithfulnessResult.faithfulness_score * 0.4 +
        relevanceResult.relevance_score * 0.4 +
        coverageResult.coverage_score * 0.2
      );

      const evaluation = {
        timestamp: new Date().toISOString(),
        question,
        answer,
        metrics: {
          faithfulness: faithfulnessResult,
          relevance: relevanceResult,
          coverage: coverageResult,
          overall_score: overallScore
        },
        grade: this.getGrade(overallScore)
      };

      console.log('Evaluation completed:', {
        overall_score: overallScore,
        grade: evaluation.grade
      });

      return evaluation;
    } catch (error) {
      console.error('Error in comprehensive evaluation:', error);
      throw error;
    }
  }

  /**
   * Konversi score numerik ke grade kategorikal
   */
  getGrade(score) {
    if (score >= 0.8) return 'Excellent';
    if (score >= 0.6) return 'Good';
    if (score >= 0.4) return 'Fair';
    return 'Poor';
  }

  /**
   * Simpan hasil evaluasi ke Firestore
   */
  async saveEvaluation(sessionId, evaluation) {
    try {
      const evaluationRef = db.collection('evaluations').doc();
      
      await evaluationRef.set({
        sessionId,
        ...evaluation,
        createdAt: new Date()
      });

      console.log('Evaluation saved to Firestore:', evaluationRef.id);
      return evaluationRef.id;
    } catch (error) {
      console.error('Error saving evaluation:', error);
      throw error;
    }
  }

  /**
   * Ambil ringkasan evaluasi untuk satu sesi
   */
  async getSessionEvaluationSummary(sessionId) {
    try {
      const evaluationsSnapshot = await db.collection('evaluations')
        .where('sessionId', '==', sessionId)
        .orderBy('timestamp', 'desc')
        .get();

      if (evaluationsSnapshot.empty) {
        return {
          sessionId,
          totalEvaluations: 0,
          averageScores: null,
          message: 'No evaluations found for this session'
        };
      }

      const evaluations = [];
      evaluationsSnapshot.forEach(doc => {
        evaluations.push(doc.data());
      });

      // Hitung rata-rata scores
      const totalEvals = evaluations.length;
      const avgFaithfulness = evaluations.reduce((sum, e) => 
        sum + (e.metrics.faithfulness.faithfulness_score || 0), 0) / totalEvals;
      const avgRelevance = evaluations.reduce((sum, e) => 
        sum + (e.metrics.relevance.relevance_score || 0), 0) / totalEvals;
      const avgCoverage = evaluations.reduce((sum, e) => 
        sum + (e.metrics.coverage.coverage_score || 0), 0) / totalEvals;
      const avgOverall = evaluations.reduce((sum, e) => 
        sum + (e.metrics.overall_score || 0), 0) / totalEvals;

      return {
        sessionId,
        totalEvaluations: totalEvals,
        averageScores: {
          faithfulness: avgFaithfulness,
          relevance: avgRelevance,
          coverage: avgCoverage,
          overall: avgOverall
        },
        grade: this.getGrade(avgOverall),
        latestEvaluations: evaluations.slice(0, 5) // 5 evaluasi terbaru
      };
    } catch (error) {
      console.error('Error getting session evaluation summary:', error);
      throw error;
    }
  }

  /**
   * Ambil semua evaluasi dengan pagination
   */
  async getAllEvaluations(limit = 50, lastDocId = null) {
    try {
      let query = db.collection('evaluations')
        .orderBy('timestamp', 'desc')
        .limit(limit);

      if (lastDocId) {
        const lastDoc = await db.collection('evaluations').doc(lastDocId).get();
        query = query.startAfter(lastDoc);
      }

      const snapshot = await query.get();
      
      const evaluations = [];
      snapshot.forEach(doc => {
        evaluations.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return {
        evaluations,
        hasMore: evaluations.length === limit,
        lastDocId: evaluations.length > 0 ? evaluations[evaluations.length - 1].id : null
      };
    } catch (error) {
      console.error('Error getting all evaluations:', error);
      throw error;
    }
  }
}

module.exports = new EvaluationService();
