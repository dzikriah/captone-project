import admin from 'firebase-admin';
import { readFile } from 'fs/promises';
import { config } from './env.js';
import logger from './logger.js';

/**
 * Firebase Admin SDK Initialization
 * Mengelola autentikasi dan akses ke Firebase services
 */

let firebaseApp = null;

export const initializeFirebaseAdmin = async () => {
  try {
    if (firebaseApp) {
      logger.info('Firebase Admin sudah diinisialisasi');
      return firebaseApp;
    }

    // Baca service account key dari file
    const serviceAccountKey = await readFile(config.firebase.credentials, 'utf8');
    const serviceAccount = JSON.parse(serviceAccountKey);

    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: config.firebase.projectId,
    });

    logger.info('Firebase Admin berhasil diinisialisasi', {
      projectId: config.firebase.projectId,
    });

    return firebaseApp;
  } catch (error) {
    logger.error('Gagal inisialisasi Firebase Admin', {
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

export const getFirebaseAdmin = () => {
  if (!firebaseApp) {
    throw new Error('Firebase Admin belum diinisialisasi. Panggil initializeFirebaseAdmin() terlebih dahulu.');
  }
  return admin;
};

export default { initializeFirebaseAdmin, getFirebaseAdmin };
