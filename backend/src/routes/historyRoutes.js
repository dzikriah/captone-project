import express from 'express';
import { verifyFirebaseToken } from './authRoutes.js';
import { getSessions, getMessages, deleteSession } from '../utils/firestore.js';
import logger from '../config/logger.js';

const router = express.Router();

/**
 * GET /history/sessions
 */
router.get('/sessions', verifyFirebaseToken, async (req, res) => {
  try {
    const { uid } = req.user;
    const limit = parseInt(req.query.limit) || 20;

    logger.debug('Get sessions request', { uid, limit });

    const sessions = await getSessions(uid, limit);

    return res.status(200).json({
      sessions,
      count: sessions.length,
    });
  } catch (error) {
    logger.error('Error get sessions', {
      error: error.message,
      stack: error.stack,
    });

    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Gagal mengambil riwayat sessions',
    });
  }
});

/**
 * GET /history/sessions/:sessionId
 */
router.get('/sessions/:sessionId', verifyFirebaseToken, async (req, res) => {
  try {
    const { uid } = req.user;
    const { sessionId } = req.params;

    logger.debug('Get messages request', { uid, sessionId });

    const messages = await getMessages(uid, sessionId);

    return res.status(200).json({
      sessionId,
      messages,
      count: messages.length,
    });
  } catch (error) {
    logger.error('Error get messages', {
      error: error.message,
      stack: error.stack,
      sessionId: req.params.sessionId,
    });

    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Gagal mengambil riwayat messages',
    });
  }
});

/**
 * DELETE /history/sessions/:sessionId
 */
router.delete('/sessions/:sessionId', verifyFirebaseToken, async (req, res) => {
  try {
    const { uid } = req.user;
    const { sessionId } = req.params;

    logger.info('Delete session request', { uid, sessionId });

    const result = await deleteSession(uid, sessionId);

    return res.status(200).json({
      success: true,
      message: 'Session berhasil dihapus',
      messagesDeleted: result.messagesDeleted,
    });
  } catch (error) {
    logger.error('Error delete session', {
      error: error.message,
      stack: error.stack,
      sessionId: req.params.sessionId,
    });

    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Gagal menghapus session',
    });
  }
});

export default router;
