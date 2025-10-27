import dotenv from 'dotenv';

dotenv.config();

/**
 * Validasi dan export environment variables
 * Memastikan semua konfigurasi penting tersedia saat runtime
 */
const requiredEnvVars = [
  'PROJECT_ID',
  'LOCATION',
  'FIREBASE_PROJECT_ID',
  'GOOGLE_APPLICATION_CREDENTIALS'
];

// Validasi environment variables wajib
requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
});

export const config = {
  // Server Configuration
  server: {
    port: parseInt(process.env.PORT) || 8080,
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  },

  // GCP Configuration
  gcp: {
    projectId: process.env.PROJECT_ID,
    location: process.env.LOCATION,
    region: process.env.GCP_REGION || process.env.LOCATION,
    credentials: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  },

  // Firebase Configuration
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    credentials: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  },

  // Vertex AI Configuration
  vertexAI: {
    model: process.env.VERTEX_AI_MODEL || 'gemini-1.5-pro',
    embeddingModel: process.env.VERTEX_AI_EMBEDDING_MODEL || 'text-embedding-004',
    endpointId: process.env.VERTEX_AI_ENDPOINT_ID,
    indexEndpoint: process.env.VERTEX_AI_INDEX_ENDPOINT,
  },

  // Firestore Configuration
  firestore: {
    collections: {
      users: process.env.FIRESTORE_COLLECTION_USERS || 'users',
      sessions: process.env.FIRESTORE_COLLECTION_SESSIONS || 'sessions',
      documents: process.env.FIRESTORE_COLLECTION_DOCUMENTS || 'documents',
    },
  },

  // GCS Configuration
  gcs: {
    bucketName: process.env.GCS_BUCKET_NAME,
    bucketPath: process.env.GCS_BUCKET_PATH || 'documents/',
  },

  // Document AI Configuration
  documentAI: {
    processorId: process.env.DOCUMENT_AI_PROCESSOR_ID,
    location: process.env.DOCUMENT_AI_LOCATION || 'us',
  },

  // RAG Configuration
  rag: {
    topK: parseInt(process.env.RAG_TOP_K) || 8,
    similarityThreshold: parseFloat(process.env.RAG_SIMILARITY_THRESHOLD) || 0.75,
    chunkSize: parseInt(process.env.RAG_CHUNK_SIZE) || 600,
    chunkOverlap: parseInt(process.env.RAG_CHUNK_OVERLAP) || 100,
    maxTokens: parseInt(process.env.RAG_MAX_TOKENS) || 400,
  },

  // Security Configuration
  security: {
    adminApiKey: process.env.ADMIN_API_KEY,
  },
};

export default config;
