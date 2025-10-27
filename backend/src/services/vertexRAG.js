/**
 * vertexRAG.js (UPDATED for Batch 3)
 * 
 * Changelog:
 * - Added source chunk extraction for evaluation
 * - Improved metadata tracking
 * - Added support for evaluation pipeline integration
 * - Enhanced error handling and logging
 * 
 * This service handles RAG operations using Vertex AI
 */

const { VertexAI } = require('@google-cloud/vertexai');
const db = require('../firestore');

class VertexRAGService {
  constructor() {
    this.vertexAI = new VertexAI({
      project: process.env.GCP_PROJECT_ID,
      location: process.env.GCP_LOCATION || 'us-central1'
    });

    this.corpusName = process.env.VERTEX_RAG_CORPUS || 'projects/{project}/locations/{location}/ragCorpora/{corpus}';
  }

  /**
   * Generate RAG response with source tracking for evaluation
   */
  async generateResponse(query, sessionId, language = 'id') {
    try {
      console.log(`Generating RAG response for session ${sessionId}, language: ${language}`);

      // Get RAG model
      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'gemini-1.5-flash-002'
      });

      // Retrieve relevant documents from RAG corpus
      const retrievedDocs = await this.retrieveDocuments(query);

      // Build context from retrieved documents
      const context = retrievedDocs.map((doc, idx) => 
        `[Document ${idx + 1}]: ${doc.content}`
      ).join('\n\n');

      // Generate response using retrieved context
      const prompt = this.buildPrompt(query, context, language);
      const result = await model.generateContent(prompt);
      const answer = result.response.text();

      // Save message to Firestore
      await this.saveMessage(sessionId, 'user', query);
      await this.saveMessage(sessionId, 'assistant', answer, {
        sources: retrievedDocs.map(d => d.source),
        sourceChunks: retrievedDocs.map(d => d.content),
        language
      });

      console.log(`RAG response generated successfully`);

      return {
        answer,
        sources: retrievedDocs.map(doc => ({
          title: doc.source,
          snippet: doc.content.substring(0, 200) + '...'
        })),
        sourceChunks: retrievedDocs.map(d => d.content), // For evaluation
        sessionId,
        language
      };
    } catch (error) {
      console.error('Error generating RAG response:', error);
      throw error;
    }
  }

  /**
   * Retrieve documents from RAG corpus
   */
  async retrieveDocuments(query, topK = 5) {
    try {
      // This is a placeholder - actual implementation depends on your RAG setup
      // You might use Vertex AI RAG API or custom vector search
      
      // Example using custom retrieval (adapt to your implementation)
      const results = await this.searchVectorStore(query, topK);
      
      return results.map(result => ({
        content: result.pageContent || result.text,
        source: result.metadata?.source || 'Unknown',
        score: result.score || 0
      }));
    } catch (error) {
      console.error('Error retrieving documents:', error);
      // Return empty array if retrieval fails
      return [];
    }
  }

  /**
   * Search vector store (implement based on your vector DB)
   */
  async searchVectorStore(query, topK) {
    // Placeholder - implement based on your vector store
    // Options: Vertex AI Vector Search, Pinecone, Weaviate, etc.
    
    try {
      // Example implementation:
      // const embedding = await this.getEmbedding(query);
      // const results = await vectorStore.search(embedding, topK);
      // return results;

      // For now, return mock data
      return [
        {
          pageContent: 'Jakarta adalah ibu kota Indonesia yang terletak di pulau Jawa.',
          metadata: { source: 'indonesia-geography.pdf' },
          score: 0.92
        },
        {
          pageContent: 'Kota Jakarta memiliki populasi lebih dari 10 juta jiwa.',
          metadata: { source: 'indonesia-demographics.pdf' },
          score: 0.85
        }
      ];
    } catch (error) {
      console.error('Error searching vector store:', error);
      return [];
    }
  }

  /**
   * Build prompt with context and language support
   */
  buildPrompt(query, context, language) {
    const languageInstructions = {
      id: 'Jawab dalam bahasa Indonesia yang jelas dan sopan.',
      en: 'Answer in clear and polite English.',
      ko: '명확하고 정중한 한국어로 답변하세요.',
      ja: '明確で丁寧な日本語で答えてください。'
    };

    return `You are a helpful AI assistant. Use the following context to answer the question accurately.

CONTEXT:
${context}

QUESTION:
${query}

INSTRUCTIONS:
- ${languageInstructions[language] || languageInstructions.id}
- Base your answer ONLY on the provided context
- If the context doesn't contain relevant information, say so clearly
- Be concise but complete
- Cite which documents you used (e.g., "According to Document 1...")

ANSWER:`;
  }

  /**
   * Save message to Firestore with metadata
   */
  async saveMessage(sessionId, role, content, metadata = {}) {
    try {
      const messageRef = db.collection('messages').doc();
      
      await messageRef.set({
        sessionId,
        role,
        content,
        timestamp: new Date(),
        ...metadata
      });

      return messageRef.id;
    } catch (error) {
      console.error('Error saving message:', error);
      throw error;
    }
  }

  /**
   * Get session history
   */
  async getSessionHistory(sessionId, limit = 50) {
    try {
      const messagesSnapshot = await db.collection('messages')
        .where('sessionId', '==', sessionId)
        .orderBy('timestamp', 'desc')
        .limit(limit)
        .get();

      const messages = [];
      messagesSnapshot.forEach(doc => {
        messages.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return messages.reverse(); // Return in chronological order
    } catch (error) {
      console.error('Error getting session history:', error);
      throw error;
    }
  }

  /**
   * Get embedding for text (useful for evaluation)
   */
  async getEmbedding(text) {
    try {
      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'text-embedding-004'
      });

      const result = await model.embedContent({
        content: [{ role: 'user', parts: [{ text }] }]
      });

      return result.embeddings[0].values;
    } catch (error) {
      console.error('Error getting embedding:', error);
      throw error;
    }
  }

  /**
   * Calculate similarity between two texts
   */
  async calculateSimilarity(text1, text2) {
    try {
      const [embedding1, embedding2] = await Promise.all([
        this.getEmbedding(text1),
        this.getEmbedding(text2)
      ]);

      // Cosine similarity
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
      console.error('Error calculating similarity:', error);
      return 0;
    }
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'gemini-1.5-flash-002'
      });

      const result = await model.generateContent('Hello');
      
      return {
        status: 'healthy',
        model: 'gemini-1.5-flash-002',
        response: result.response.text().substring(0, 50)
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}

module.exports = new VertexRAGService();
