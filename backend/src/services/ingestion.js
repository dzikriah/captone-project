import { Storage } from '@google-cloud/storage';
import { DocumentProcessorServiceClient } from '@google-cloud/documentai';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/env.js';
import logger from '../config/logger.js';
import { cleanText } from './textCleaner.js';
import { getEmbeddingModel } from './vertexClient.js';
import { upsertToMatchingEngine } from './matchingEngine.js';
import { saveDocumentMetadata } from '../utils/firestore.js';

/**
 * Document Ingestion Pipeline Service
 * Pipeline: GCS → Document AI → Cleaning → Chunking → Embedding → Vector Store
 */

const storage = new Storage({
  projectId: config.gcp.projectId,
});

const docAIClient = new DocumentProcessorServiceClient();

/**
 * Ekstraksi teks dari PDF menggunakan Document AI
 */
const extractTextFromPDF = async (gcsUri) => {
  try {
    logger.info('Memulai ekstraksi teks dari PDF', { gcsUri });

    const name = `projects/${config.gcp.projectId}/locations/${config.documentAI.location}/processors/${config.documentAI.processorId}`;

    const bucket = storage.bucket(config.gcs.bucketName);
    const fileName = gcsUri.replace(`gs://${config.gcs.bucketName}/`, '');
    const file = bucket.file(fileName);
    
    const [fileContent] = await file.download();

    const request = {
      name,
      rawDocument: {
        content: fileContent.toString('base64'),
        mimeType: 'application/pdf',
      },
    };

    const [result] = await docAIClient.processDocument(request);
    const { document } = result;

    if (!document || !document.text) {
      throw new Error('Tidak ada teks yang diekstraksi dari dokumen');
    }

    logger.info('Ekstraksi teks berhasil', {
      fileName,
      textLength: document.text.length,
      pageCount: document.pages?.length || 0,
    });

    return {
      text: document.text,
      pageCount: document.pages?.length || 0,
      fileName,
    };
  } catch (error) {
    logger.error('Error ekstraksi teks PDF', {
      gcsUri,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Chunking teks dengan overlap
 */
const chunkText = (textBlocks, chunkSize = 600, overlap = 100) => {
  try {
    const chunks = [];
    const estimatedChunkChars = chunkSize * 4;
    const overlapChars = overlap * 4;

    let currentChunk = '';
    let previousOverlap = '';

    textBlocks.forEach((block, index) => {
      if (previousOverlap && currentChunk.length === 0) {
        currentChunk = previousOverlap;
      }

      currentChunk += (currentChunk ? '\n\n' : '') + block;

      if (currentChunk.length >= estimatedChunkChars || index === textBlocks.length - 1) {
        if (currentChunk.trim().length > 0) {
          chunks.push({
            id: uuidv4(),
            text: currentChunk.trim(),
            tokenCount: Math.ceil(currentChunk.length / 4),
            chunkIndex: chunks.length,
          });

          previousOverlap = currentChunk.slice(-overlapChars);
          currentChunk = '';
        }
      }
    });

    logger.info('Chunking selesai', {
      totalChunks: chunks.length,
      avgTokensPerChunk: Math.floor(chunks.reduce((sum, c) => sum + c.tokenCount, 0) / chunks.length),
    });

    return chunks;
  } catch (error) {
    logger.error('Error chunking text', {
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Generate embeddings untuk chunks
 */
const generateEmbeddings = async (chunks) => {
  try {
    logger.info('Memulai generate embeddings', { chunkCount: chunks.length });

    const embeddingModel = getEmbeddingModel();
    const embeddings = [];

    const batchSize = 5;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (chunk) => {
        const result = await embeddingModel.generateContent({
          contents: [{ role: 'user', parts: [{ text: chunk.text }] }],
        });

        const embedding = result.response.candidates[0].content.parts[0].embedding || 
                         result.response.embeddings?.[0]?.values || [];

        return {
          id: chunk.id,
          embedding,
          text: chunk.text,
          tokenCount: chunk.tokenCount,
          chunkIndex: chunk.chunkIndex,
        };
      });

      const batchResults = await Promise.all(batchPromises);
      embeddings.push(...batchResults);

      logger.debug(`Batch ${Math.floor(i / batchSize) + 1} selesai`, {
        processed: embeddings.length,
        total: chunks.length,
      });
    }

    logger.info('Generate embeddings berhasil', {
      totalEmbeddings: embeddings.length,
    });

    return embeddings;
  } catch (error) {
    logger.error('Error generate embeddings', {
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Main ingestion function
 */
export const ingestDocument = async (gcsUri, metadata = {}) => {
  try {
    logger.info('Memulai ingestion pipeline', { gcsUri });

    const { text, pageCount, fileName } = await extractTextFromPDF(gcsUri);
    const { textBlocks, stats } = cleanText(text);
    const chunks = chunkText(textBlocks, config.rag.chunkSize, config.rag.chunkOverlap);
    const embeddings = await generateEmbeddings(chunks);

    await upsertToMatchingEngine(embeddings, {
      docId: metadata.docId || fileName,
      fileName,
      source: metadata.source || 'unknown',
    });

    const docMetadata = {
      docId: metadata.docId || fileName,
      title: metadata.title || fileName,
      fileName,
      source: metadata.source || 'unknown',
      language: metadata.language || 'id',
      version: metadata.version || '1.0',
      pageCount,
      chunkCount: chunks.length,
      cleaningStats: stats,
      gcsUri,
      ingestedAt: new Date().toISOString(),
    };

    await saveDocumentMetadata(docMetadata);

    logger.info('Ingestion pipeline berhasil', {
      docId: docMetadata.docId,
      chunkCount: chunks.length,
    });

    return {
      success: true,
      docId: docMetadata.docId,
      chunkCount: chunks.length,
      metadata: docMetadata,
    };

    // TODO: Implementasi trigger otomatis dari Cloud Storage event
  } catch (error) {
    logger.error('Error ingestion pipeline', {
      gcsUri,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Batch ingestion
 */
export const batchIngestDocuments = async (gcsUriList) => {
  const results = [];

  for (const gcsUri of gcsUriList) {
    try {
      const result = await ingestDocument(gcsUri);
      results.push(result);
    } catch (error) {
      results.push({
        success: false,
        gcsUri,
        error: error.message,
      });
    }
  }

  logger.info('Batch ingestion selesai', {
    total: gcsUriList.length,
    success: results.filter(r => r.success).length,
  });

  return results;
};

export default {
  ingestDocument,
  batchIngestDocuments,
};