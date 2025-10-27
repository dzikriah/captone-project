import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env.js';
import logger from './config/logger.js';
import { initializeFirebaseAdmin } from './config/firebaseAdmin.js';
import { initializeVertexAI } from './services/vertexClient.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import healthRoutes from './routes/healthRoutes.js';

/**
 * Korea-Japan RAG Backend Service
 * Backend API untuk web service RAG berbasis Vertex AI
 */

const app = express();

// === Middleware ===

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: config.server.frontendUrl,
  credentials: true,
}));

// Request parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging dengan Morgan + Winston
app.use(morgan('combined', { stream: logger.stream }));

// === Routes ===

app.use('/health', healthRoutes);
app.use('/auth', authRoutes);
app.use('/chat', chatRoutes);
app.use('/history', historyRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Korea-Japan RAG Backend API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      auth: '/auth/login',
      chat: '/chat',
      history: '/history/sessions',
    },
  });
});

// === Error Handling ===

// 404 handler
app.use((req, res) => {
  logger.warn('404 Not Found', {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });

  res.status(404).json({
    error: 'Not Found',
    message: 'Endpoint tidak ditemukan',
    path: req.path,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
  });

  res.status(err.status || 500).json({
    error: err.name || 'Internal Server Error',
    message: err.message || 'Terjadi kesalahan pada server',
  });
});

// === Server Initialization ===

const startServer = async () => {
  try {
    logger.info('Menginisialisasi backend service...');

    // Inisialisasi Firebase Admin
    await initializeFirebaseAdmin();
    logger.info('✓ Firebase Admin initialized');

    // Inisialisasi Vertex AI
    initializeVertexAI();
    logger.info('✓ Vertex AI client initialized');

    // Start server
    const PORT = config.server.port;
    app.listen(PORT, () => {
      logger.info(`🚀 Server berjalan di port ${PORT}`);
      logger.info(`Environment: ${config.server.nodeEnv}`);
      logger.info(`GCP Project: ${config.gcp.projectId}`);
      logger.info(`Region: ${config.gcp.region}`);
    });
  } catch (error) {
    logger.error('Gagal menjalankan server', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  process.exit(0);
});

// Start the server
startServer();

export default app;
