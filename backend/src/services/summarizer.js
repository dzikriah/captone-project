/**
 * summarizer.js
 * 
 * Service untuk meringkas percakapan secara otomatis menggunakan Vertex AI.
 * 
 * Fitur:
 * - Auto-summarization setiap N pesan (default: 10)
 * - Simpan ke Firestore (sessionSummaries collection)
 * - Simpan file teks ke GCS (summaries/ folder)
 * - Support multi-bahasa (ID, EN, KO, JA)
 * 
 * Dependencies: @google-cloud/vertexai, @google-cloud/storage
 */

const { VertexAI } = require('@google-cloud/vertexai');
const { Storage } = require('@google-cloud/storage');
const db = require('../firestore');

class SummarizerService {
  constructor() {
    this.vertexAI = new VertexAI({
      project: process.env.GCP_PROJECT_ID,
      location: process.env.GCP_LOCATION || 'us-central1'
    });
    
    this.storage = new Storage({
      projectId: process.env.GCP_PROJECT_ID
    });
    
    this.bucketName = process.env.GCS_BUCKET_NAME || 'rag-storage-bucket';
    this.messagesThreshold = 10; // Summarize setiap 10 pesan
  }

  /**
   * Generate ringkasan dari array messages menggunakan Gemini
   */
  async generateSummary(messages, language = 'id') {
    try {
      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'gemini-1.5-flash-002'
      });

      // Format messages menjadi conversation text
      const conversationText = messages.map(msg => 
        `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
      ).join('\n\n');

      // Language-specific prompts
      const languagePrompts = {
        id: 'Buatlah ringkasan singkat dari percakapan berikut dalam bahasa Indonesia. Fokus pada poin-poin penting dan keputusan yang dibuat.',
        en: 'Create a concise summary of the following conversation in English. Focus on key points and decisions made.',
        ko: '다음 대화를 한국어로 간략하게 요약하세요. 주요 사항과 결정 사항에 중점을 두세요.',
        ja: '次の会話を日本語で簡潔に要約してください。重要なポイントと決定事項に焦点を当ててください。'
      };

      const prompt = `${languagePrompts[language] || languagePrompts.id}

CONVERSATION:
${conversationText}

SUMMARY (in ${language.toUpperCase()}):`;

      const result = await model.generateContent(prompt);
      const summary = result.response.text();

      console.log(`Summary generated in ${language}, length: ${summary.length} chars`);
      
      return summary;
    } catch (error) {
      console.error('Error generating summary:', error);
      throw error;
    }
  }

  /**
   * Cek apakah session perlu di-summarize
   */
  async shouldSummarize(sessionId) {
    try {
      const messagesSnapshot = await db.collection('messages')
        .where('sessionId', '==', sessionId)
        .orderBy('timestamp', 'desc')
        .limit(1)
        .get();

      if (messagesSnapshot.empty) {
        return false;
      }

      // Hitung total messages dalam session
      const totalMessagesSnapshot = await db.collection('messages')
        .where('sessionId', '==', sessionId)
        .get();
      
      const totalMessages = totalMessagesSnapshot.size;

      // Cek kapan terakhir kali di-summarize
      const lastSummarySnapshot = await db.collection('sessionSummaries')
        .where('sessionId', '==', sessionId)
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get();

      if (lastSummarySnapshot.empty) {
        // Belum pernah di-summarize, cek apakah sudah cukup messages
        return totalMessages >= this.messagesThreshold;
      }

      const lastSummary = lastSummarySnapshot.docs[0].data();
      const messagesSinceLastSummary = totalMessages - (lastSummary.messageCount || 0);

      return messagesSinceLastSummary >= this.messagesThreshold;
    } catch (error) {
      console.error('Error checking if should summarize:', error);
      return false;
    }
  }

  /**
   * Ambil messages untuk di-summarize
   */
  async getMessagesToSummarize(sessionId) {
    try {
      // Ambil timestamp summary terakhir
      const lastSummarySnapshot = await db.collection('sessionSummaries')
        .where('sessionId', '==', sessionId)
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get();

      let query = db.collection('messages')
        .where('sessionId', '==', sessionId)
        .orderBy('timestamp', 'asc');

      if (!lastSummarySnapshot.empty) {
        const lastSummary = lastSummarySnapshot.docs[0].data();
        query = query.where('timestamp', '>', lastSummary.lastMessageTimestamp);
      }

      const messagesSnapshot = await query.get();
      
      const messages = [];
      messagesSnapshot.forEach(doc => {
        const data = doc.data();
        messages.push({
          role: data.role,
          content: data.content,
          timestamp: data.timestamp
        });
      });

      return messages;
    } catch (error) {
      console.error('Error getting messages to summarize:', error);
      throw error;
    }
  }

  /**
   * Upload summary text ke GCS
   */
  async uploadSummaryToGCS(sessionId, summary, timestamp) {
    try {
      const bucket = this.storage.bucket(this.bucketName);
      const fileName = `summaries/${sessionId}_${timestamp}.txt`;
      const file = bucket.file(fileName);

      await file.save(summary, {
        contentType: 'text/plain',
        metadata: {
          sessionId,
          timestamp,
          type: 'conversation_summary'
        }
      });

      const publicUrl = `https://storage.googleapis.com/${this.bucketName}/${fileName}`;
      
      console.log('Summary uploaded to GCS:', publicUrl);
      
      return {
        fileName,
        publicUrl
      };
    } catch (error) {
      console.error('Error uploading summary to GCS:', error);
      throw error;
    }
  }

  /**
   * Simpan summary ke Firestore
   */
  async saveSummaryToFirestore(sessionId, summary, messages, gcsInfo) {
    try {
      const summaryRef = db.collection('sessionSummaries').doc();
      
      const summaryData = {
        sessionId,
        summary,
        messageCount: messages.length,
        lastMessageTimestamp: messages[messages.length - 1].timestamp,
        gcsFileName: gcsInfo.fileName,
        gcsUrl: gcsInfo.publicUrl,
        createdAt: new Date()
      };

      await summaryRef.set(summaryData);

      console.log('Summary saved to Firestore:', summaryRef.id);
      
      return {
        id: summaryRef.id,
        ...summaryData
      };
    } catch (error) {
      console.error('Error saving summary to Firestore:', error);
      throw error;
    }
  }

  /**
   * Main function: Summarize session
   */
  async summarizeSession(sessionId, language = 'id') {
    try {
      console.log(`Starting summarization for session ${sessionId}...`);

      // Cek apakah perlu di-summarize
      const shouldSummarize = await this.shouldSummarize(sessionId);
      
      if (!shouldSummarize) {
        console.log('Not enough messages to summarize yet');
        return {
          success: false,
          message: 'Not enough new messages to generate summary'
        };
      }

      // Ambil messages yang perlu di-summarize
      const messages = await this.getMessagesToSummarize(sessionId);
      
      if (messages.length === 0) {
        console.log('No new messages to summarize');
        return {
          success: false,
          message: 'No new messages to summarize'
        };
      }

      // Generate summary
      const summary = await this.generateSummary(messages, language);

      // Upload ke GCS
      const timestamp = Date.now();
      const gcsInfo = await this.uploadSummaryToGCS(sessionId, summary, timestamp);

      // Simpan ke Firestore
      const summaryData = await this.saveSummaryToFirestore(
        sessionId, 
        summary, 
        messages, 
        gcsInfo
      );

      console.log('Summarization completed successfully');

      return {
        success: true,
        summary: summaryData
      };
    } catch (error) {
      console.error('Error in summarizeSession:', error);
      throw error;
    }
  }

  /**
   * Ambil semua summaries untuk satu session
   */
  async getSessionSummaries(sessionId) {
    try {
      const summariesSnapshot = await db.collection('sessionSummaries')
        .where('sessionId', '==', sessionId)
        .orderBy('createdAt', 'desc')
        .get();

      const summaries = [];
      summariesSnapshot.forEach(doc => {
        summaries.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return summaries;
    } catch (error) {
      console.error('Error getting session summaries:', error);
      throw error;
    }
  }

  /**
   * Generate comprehensive session report
   * Menggabungkan semua summaries menjadi satu laporan lengkap
   */
  async generateSessionReport(sessionId, language = 'id') {
    try {
      const summaries = await this.getSessionSummaries(sessionId);
      
      if (summaries.length === 0) {
        return {
          success: false,
          message: 'No summaries found for this session'
        };
      }

      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'gemini-1.5-flash-002'
      });

      const summariesText = summaries.map((s, idx) => 
        `Part ${idx + 1} (${s.messageCount} messages):\n${s.summary}`
      ).join('\n\n---\n\n');

      const languagePrompts = {
        id: 'Buatlah laporan komprehensif dari ringkasan-ringkasan percakapan berikut dalam bahasa Indonesia. Identifikasi tema utama, poin penting, dan kesimpulan.',
        en: 'Create a comprehensive report from the following conversation summaries in English. Identify main themes, key points, and conclusions.',
        ko: '다음 대화 요약에서 한국어로 포괄적인 보고서를 작성하세요. 주요 주제, 핵심 사항 및 결론을 식별하세요.',
        ja: '次の会話要約から日本語で包括的なレポートを作成してください。主要なテーマ、重要なポイント、結論を特定してください。'
      };

      const prompt = `${languagePrompts[language] || languagePrompts.id}

CONVERSATION SUMMARIES:
${summariesText}

COMPREHENSIVE REPORT (in ${language.toUpperCase()}):`;

      const result = await model.generateContent(prompt);
      const report = result.response.text();

      // Upload report ke GCS
      const timestamp = Date.now();
      const gcsInfo = await this.uploadSummaryToGCS(
        sessionId, 
        `COMPREHENSIVE REPORT\n\n${report}`, 
        `report_${timestamp}`
      );

      return {
        success: true,
        report,
        gcsUrl: gcsInfo.publicUrl,
        totalSummaries: summaries.length
      };
    } catch (error) {
      console.error('Error generating session report:', error);
      throw error;
    }
  }

  /**
   * Auto-trigger summarization setelah chat
   * Dipanggil dari chatRoutes setelah setiap respons
   */
  async autoSummarize(sessionId, language = 'id') {
    try {
      const shouldSummarize = await this.shouldSummarize(sessionId);
      
      if (shouldSummarize) {
        // Run summarization in background (don't wait)
        this.summarizeSession(sessionId, language)
          .then(() => console.log(`Auto-summarization completed for session ${sessionId}`))
          .catch(err => console.error(`Auto-summarization failed for session ${sessionId}:`, err));
        
        return { triggered: true };
      }
      
      return { triggered: false };
    } catch (error) {
      console.error('Error in autoSummarize:', error);
      return { triggered: false, error: error.message };
    }
  }
}

module.exports = new SummarizerService();
