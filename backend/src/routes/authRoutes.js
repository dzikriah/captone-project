import express from 'express';
import { getFirebaseAdmin } from '../config/firebaseAdmin.js';
import { saveUser } from '../utils/firestore.js';
import logger from '../config/logger.js';

const router = express.Router();

/**
 * Middleware untuk verifikasi Firebase ID Token
 */
export const verifyFirebaseToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Token tidak ditemukan. Gunakan header: Authorization: Bearer <token>',
      });
    }

    const idToken = authHeader.split('Bearer ')[1];
    const admin = getFirebaseAdmin();
    const decodedToken = await admin.auth().verifyIdToken(idToken);

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name,
      picture: decodedToken.picture,
    };

    logger.debug('Token berhasil diverifikasi', {
      uid: req.user.uid,
      email: req.user.email,
    });

    next();
  } catch (error) {
    logger.error('Error verifikasi token', {
      error: error.message,
      stack: error.stack,
    });

    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Token tidak valid atau expired',
    });
  }
};

/**
 * POST /auth/login
 */
router.post('/login', verifyFirebaseToken, async (req, res) => {
  try {
    const { uid, email, name, picture } = req.user;

    const user = await saveUser({
      uid,
      email,
      name,
      photoURL: picture,
    });

    logger.info('User login berhasil', {
      uid: user.uid,
      email: user.email,
    });

    return res.status(200).json({
      uid: user.uid,
      name: user.name,
      email: user.email,
      photoURL: user.photoURL,
      message: 'Login success',
    });
  } catch (error) {
    logger.error('Error login', {
      error: error.message,
      stack: error.stack,
    });

    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Gagal memproses login',
    });
  }
});

/**
 * GET /auth/verify
 */
router.get('/verify', verifyFirebaseToken, (req, res) => {
  return res.status(200).json({
    valid: true,
    user: req.user,
  });
});

export default router;
