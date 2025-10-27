import { Firestore, Timestamp } from '@google-cloud/firestore';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/env.js';
import logger from '../config/logger.js';

/**
 * Firestore Utility Service
 * Mengelola CRUD operations untuk user, session, dan document metadata
 */

const db = new Firestore({
  projectId: config.gcp.projectId,
});

const collections = config.firestore.collections;

/**
 * Simpan atau update user
 */
export const saveUser = async (userData) => {
  try {
    const userRef = db.collection(collections.users).doc(userData.uid);

    const user = {
      uid: userData.uid,
      email: userData.email,
      name: userData.name,
      photoURL: userData.photoURL || null,
      createdAt: Timestamp.now(),
      lastLoginAt: Timestamp.now(),
    };

    await userRef.set(user, { merge: true });

    logger.info('User berhasil disimpan', { uid: userData.uid });

    return user;
  } catch (error) {
    logger.error('Error save user', {
      uid: userData.uid,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Ambil data user
 */
export const getUser = async (uid) => {
  try {
    const userRef = db.collection(collections.users).doc(uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      return null;
    }

    return doc.data();
  } catch (error) {
    logger.error('Error get user', {
      uid,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Buat session baru
 */
export const createSession = async (uid, sessionData = {}) => {
  try {
    const sessionId = uuidv4();
    const sessionRef = db
      .collection(collections.users)
      .doc(uid)
      .collection(collections.sessions)
      .doc(sessionId);

    const session = {
      sessionId,
      uid,
      title: sessionData.title || 'Chat Baru',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      messageCount: 0,
    };

    await sessionRef.set(session);

    logger.info('Session berhasil dibuat', { uid, sessionId });

    return session;
  } catch (error) {
    logger.error('Error create session', {
      uid,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Simpan message ke session
 */
export const saveMessage = async (uid, sessionId, messageData) => {
  try {
    const messageId = uuidv4();
    const messageRef = db
      .collection(collections.users)
      .doc(uid)
      .collection(collections.sessions)
      .doc(sessionId)
      .collection('messages')
      .doc(messageId);

    const message = {
      messageId,
      query: messageData.query,
      answer: messageData.answer,
      citations: messageData.citations || [],
      contextsFound: messageData.contextsFound || 0,
      avgSimilarity: messageData.avgSimilarity || null,
      timestamp: Timestamp.now(),
    };

    await messageRef.set(message);

    // Update session metadata
    const sessionRef = db
      .collection(collections.users)
      .doc(uid)
      .collection(collections.sessions)
      .doc(sessionId);

    await sessionRef.update({
      updatedAt: Timestamp.now(),
      messageCount: Firestore.FieldValue.increment(1),
      lastMessage: messageData.query.substring(0, 100),
    });

    logger.info('Message berhasil disimpan', {
      uid,
      sessionId,
      messageId,
    });

    return message;
  } catch (error) {
    logger.error('Error save message', {
      uid,
      sessionId,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Ambil semua sessions user
 */
export const getSessions = async (uid, limit = 20) => {
  try {
    const sessionsRef = db
      .collection(collections.users)
      .doc(uid)
      .collection(collections.sessions)
      .orderBy('updatedAt', 'desc')
      .limit(limit);

    const snapshot = await sessionsRef.get();

    const sessions = [];
    snapshot.forEach((doc) => {
      sessions.push({
        sessionId: doc.id,
        ...doc.data(),
      });
    });

    logger.debug('Sessions retrieved', {
      uid,
      sessionCount: sessions.length,
    });

    return sessions;
  } catch (error) {
    logger.error('Error get sessions', {
      uid,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Ambil messages dalam session
 */
export const getMessages = async (uid, sessionId) => {
  try {
    const messagesRef = db
      .collection(collections.users)
      .doc(uid)
      .collection(collections.sessions)
      .doc(sessionId)
      .collection('messages')
      .orderBy('timestamp', 'asc');

    const snapshot = await messagesRef.get();

    const messages = [];
    snapshot.forEach((doc) => {
      messages.push({
        messageId: doc.id,
        ...doc.data(),
      });
    });

    logger.debug('Messages retrieved', {
      uid,
      sessionId,
      messageCount: messages.length,
    });

    return messages;
  } catch (error) {
    logger.error('Error get messages', {
      uid,
      sessionId,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Hapus session
 */
export const deleteSession = async (uid, sessionId) => {
  try {
    const messagesRef = db
      .collection(collections.users)
      .doc(uid)
      .collection(collections.sessions)
      .doc(sessionId)
      .collection('messages');

    const messagesSnapshot = await messagesRef.get();
    const deletePromises = messagesSnapshot.docs.map((doc) => doc.ref.delete());
    await Promise.all(deletePromises);

    const sessionRef = db
      .collection(collections.users)
      .doc(uid)
      .collection(collections.sessions)
      .doc(sessionId);

    await sessionRef.delete();

    logger.info('Session berhasil dihapus', {
      uid,
      sessionId,
      messagesDeleted: messagesSnapshot.size,
    });

    return {
      success: true,
      messagesDeleted: messagesSnapshot.size,
    };
  } catch (error) {
    logger.error('Error delete session', {
      uid,
      sessionId,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }

  // TODO: Implementasi delete all sessions
};

/**
 * Simpan document metadata
 */
export const saveDocumentMetadata = async (metadata) => {
  try {
    const docRef = db.collection(collections.documents).doc(metadata.docId);

    await docRef.set(metadata, { merge: true });

    logger.info('Document metadata berhasil disimpan', {
      docId: metadata.docId,
    });

    return metadata;
  } catch (error) {
    logger.error('Error save document metadata', {
      docId: metadata.docId,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Ambil document metadata
 */
export const getDocumentMetadata = async (docId) => {
  try {
    const docRef = db.collection(collections.documents).doc(docId);
    const doc = await docRef.get();

    if (!doc.exists) {
      logger.warn('Document metadata tidak ditemukan', { docId });
      return null;
    }

    return doc.data();
  } catch (error) {
    logger.error('Error get document metadata', {
      docId,
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

export default {
  saveUser,
  getUser,
  createSession,
  saveMessage,
  getSessions,
  getMessages,
  deleteSession,
  saveDocumentMetadata,
  getDocumentMetadata,
};
