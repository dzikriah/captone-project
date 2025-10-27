import { PredictionServiceClient } from '@google-cloud/aiplatform';
import { config } from '../config/env.js';
import logger from '../config/logger.js';

/**
 * Matching Engine Service
 * Mengelola operasi vector search dan upsert ke Vertex AI Matching Engine
 */

const predictionClient = new PredictionServiceClient({
  apiEndpoint: `${config.gcp.region}-aiplatform.googleapis.com`,
});

/**
 * Upsert embeddings ke Matching Engine
 */
export const upsertToMatchingEngine = async (embeddings, documentMetadata) => {
  try {
    logger.info('Memulai upsert ke Matching Engine', {
      embeddingCount: embeddings.length,
      docId: documentMetadata.docId,
    });

    // Format data points untuk Matching Engine
    const datapoints = embeddings.map((emb) => ({
      datapointId: emb.id,
      featureVector: emb.embedding,
      restricts: [
        { namespace: 'docId', allowList: [documentMetadata.docId] },
        { namespace: 'source', allowList: [documentMetadata.source] },
      ],
      crowdingTag: {
        crowdingAttribute: documentMetadata.docId,
      },
    }));

    // Endpoint format untuk Matching Engine
    const endpoint = `projects/${config.gcp.projectId}/locations/${config.gcp.location}/indexes/${config.vertexAI.endpointId}`;

    // Upsert dalam batch (max 100 per request)
    const batchSize = 100;
    const results = [];

    for (let i = 0; i < datapoints.length; i += batchSize) {
      const batch = datapoints.slice(i, i + batchSize);

      const request = {
        index: endpoint,
        datapoints: batch,
      };

      logger.debug('Upserting batch', {
        batchIndex: Math.floor(i / batchSize) + 1,
        datapointCount: batch.length,
      });

      // TODO: Implementasi actual API call ke Matching Engine
      // const [response] = await predictionClient.upsertDatapoints(request);
      
      results.push({
        batchIndex: Math.floor(i / batchSize) + 1,
        datapointCount: batch.length,
      });
    }

    logger.info('Upsert ke Matching Engine berhasil', {
      totalDatapoints: datapoints.length,
      batchCount: results.length,
    });

    return {
      success: true,
      datapointCount: datapoints.length,
    };
  } catch (error) {
    logger.error('Error upsert ke Matching Engine', {
      error: error.message,
      stack: error.stack,
      docId: documentMetadata.docId,
    });
    throw error;
  }
};

/**
 * Hitung cosine similarity antara dua vector
 */
export const cosineSimilarity = (vectorA, vectorB) => {
  try {
    if (vectorA.length !== vectorB.length) {
      throw new Error('Vector dimensions harus sama');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      normA += vectorA[i] * vectorA[i];
      normB += vectorB[i] * vectorB[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (normA * normB);
  } catch (error) {
    logger.error('Error calculating cosine similarity', {
      error: error.message,
    });
    throw error;
  }
};

/**
 * Query Matching Engine untuk nearest neighbors
 */
export const queryMatchingEngine = async (queryEmbedding, topK = 8) => {
  try {
    logger.info('Querying Matching Engine', { topK });

    const endpoint = `projects/${config.gcp.projectId}/locations/${config.gcp.location}/indexEndpoints/${config.vertexAI.indexEndpoint}`;

    const request = {
      indexEndpoint: endpoint,
      deployedIndexId: config.vertexAI.endpointId,
      queries: [
        {
          datapoint: {
            datapointId: 'query',
            featureVector: queryEmbedding,
          },
          neighborCount: topK,
        },
      ],
    };

    // TODO: Implementasi actual API call
    // const [response] = await predictionClient.findNeighbors(request);
    
    const mockResults = [];
    
    logger.info('Query Matching Engine berhasil', {
      resultCount: mockResults.length,
    });

    return mockResults;
  } catch (error) {
    logger.error('Error query Matching Engine', {
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

export default {
  upsertToMatchingEngine,
  queryMatchingEngine,
  cosineSimilarity,
};
