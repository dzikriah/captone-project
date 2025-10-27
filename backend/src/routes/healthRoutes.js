import express from 'express';
import logger from '../config/logger.js';

const router = express.Router();

/**
 * GET /health
 */
router.get('/', (req, res) => {
  logger.debug('Health check request');

  return res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Korea-Japan RAG Backend',
    version: '1.0.0',
  });
});

/**
 * GET /health/ready
 */
router.get('/ready', (req, res) => {
  // TODO: Tambahkan check ke dependencies (Firestore, Vertex AI)
  return res.status(200).json({
    ready: true,
    timestamp: new Date().toISOString(),
  });
});

export default router;
