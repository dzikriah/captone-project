import { VertexAI } from '@google-cloud/vertexai';
import { config } from '../config/env.js';
import logger from '../config/logger.js';

/**
 * Vertex AI Client Service
 * Mengelola koneksi ke Vertex AI untuk Gemini dan Embedding API
 */

let vertexAIClient = null;

export const initializeVertexAI = () => {
  try {
    if (vertexAIClient) {
      logger.info('Vertex AI client sudah diinisialisasi');
      return vertexAIClient;
    }

    vertexAIClient = new VertexAI({
      project: config.gcp.projectId,
      location: config.gcp.location,
    });

    logger.info('Vertex AI client berhasil diinisialisasi', {
      project: config.gcp.projectId,
      location: config.gcp.location,
    });

    return vertexAIClient;
  } catch (error) {
    logger.error('Gagal inisialisasi Vertex AI client', {
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Mendapatkan generative model (Gemini)
 */
export const getGenerativeModel = () => {
  try {
    if (!vertexAIClient) {
      throw new Error('Vertex AI client belum diinisialisasi');
    }

    return vertexAIClient.getGenerativeModel({
      model: config.vertexAI.model,
    });
  } catch (error) {
    logger.error('Gagal mendapatkan generative model', {
      error: error.message,
    });
    throw error;
  }
};

/**
 * Mendapatkan model untuk text embedding
 */
export const getEmbeddingModel = () => {
  try {
    if (!vertexAIClient) {
      throw new Error('Vertex AI client belum diinisialisasi');
    }

    return vertexAIClient.preview.getGenerativeModel({
      model: config.vertexAI.embeddingModel,
    });
  } catch (error) {
    logger.error('Gagal mendapatkan embedding model', {
      error: error.message,
    });
    throw error;
  }
};

export default {
  initializeVertexAI,
  getGenerativeModel,
  getEmbeddingModel,
};
