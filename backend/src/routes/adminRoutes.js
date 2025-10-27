/**
 * adminRoutes.js
 * 
 * Backend routes untuk Admin Dashboard
 * Menyediakan endpoints untuk:
 * - Evaluations statistics dan listing
 * - Summaries management
 * - Knowledge Base management
 */

const express = require('express');
const router = express.Router();
const db = require('../firestore');
const evaluationService = require('../services/evaluationService');
const summarizer = require('../services/summarizer');

/**
 * Middleware untuk admin authentication (placeholder)
 * TODO: Implement proper authentication
 */
const requireAdmin = (req, res, next) => {
  // Placeholder - implement proper auth
  // Check JWT token, session, atau OAuth
  
  const isAdmin = true; // TODO: Implement real check
  
  if (!isAdmin) {
    return res.status(403).json({ error: 'Forbidden - Admin access required' });
  }
  
  next();
};

// Apply admin middleware to all routes
router.use(requireAdmin);

// ==================== EVALUATIONS ENDPOINTS ====================

/**
 * GET /api/admin/evaluations
 * Get all evaluations with pagination
 */
router.get('/evaluations', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const lastDocId = req.query.lastDocId || null;

    const result = await evaluationService.getAllEvaluations(limit, lastDocId);

    res.json({
      success: true,
      evaluations: result.evaluations,
      hasMore: result.hasMore,
      lastDocId: result.lastDocId,
      page
    });
  } catch (error) {
    console.error('Error getting evaluations:', error);
    res.status(500).json({
      error: 'Failed to fetch evaluations',
      message: error.message
    });
  }
});

/**
 * GET /api/admin/evaluations/stats
 * Get evaluation statistics
 */
router.get('/evaluations/stats', async (req, res) => {
  try {
    // Get all evaluations (consider adding date range filter for better performance)
    const evaluationsSnapshot = await db.collection('evaluations')
      .orderBy('timestamp', 'desc')
      .limit(1000) // Limit for performance
      .get();

    if (evaluationsSnapshot.empty) {
      return res.json({
        success: true,
        totalSessions: 0,
        avgScore: 0,
        totalEvaluations: 0,
        gradeDistribution: {}
      });
    }

    // Calculate statistics
    const evaluations = [];
    evaluationsSnapshot.forEach(doc => {
      evaluations.push(doc.data());
    });

    // Unique sessions
    const uniqueSessions = new Set(evaluations.map(e => e.sessionId));
    
    // Average score
    const totalScore = evaluations.reduce((sum, e) => 
      sum + (e.metrics?.overall_score || 0), 0
    );
    const avgScore = totalScore / evaluations.length;

    // Grade distribution
    const gradeDistribution = {};
    evaluations.forEach(e => {
      const grade = e.grade || 'Unknown';
      gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
    });

    res.json({
      success: true,
      totalSessions: uniqueSessions.size,
      avgScore: avgScore,
      totalEvaluations: evaluations.length,
      gradeDistribution,
      avgMetrics: {
        faithfulness: evaluations.reduce((sum, e) => 
          sum + (e.metrics?.faithfulness?.faithfulness_score || 0), 0) / evaluations.length,
        relevance: evaluations.reduce((sum, e) => 
          sum + (e.metrics?.relevance?.relevance_score || 0), 0) / evaluations.length,
        coverage: evaluations.reduce((sum, e) => 
          sum + (e.metrics?.coverage?.coverage_score || 0), 0) / evaluations.length
      }
    });
  } catch (error) {
    console.error('Error getting evaluation stats:', error);
    res.status(500).json({
      error: 'Failed to fetch evaluation statistics',
      message: error.message
    });
  }
});

// ==================== SUMMARIES ENDPOINTS ====================

/**
 * GET /api/admin/summaries
 * Get all summaries with pagination
 */
router.get('/summaries', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const summariesSnapshot = await db.collection('sessionSummaries')
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .offset(offset)
      .get();

    const summaries = [];
    summariesSnapshot.forEach(doc => {
      summaries.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      summaries,
      count: summaries.length,
      hasMore: summaries.length === limit
    });
  } catch (error) {
    console.error('Error getting summaries:', error);
    res.status(500).json({
      error: 'Failed to fetch summaries',
      message: error.message
    });
  }
});

/**
 * GET /api/admin/summaries/stats
 * Get summary statistics
 */
router.get('/summaries/stats', async (req, res) => {
  try {
    const summariesSnapshot = await db.collection('sessionSummaries')
      .orderBy('createdAt', 'desc')
      .limit(1000)
      .get();

    const totalSummaries = summariesSnapshot.size;
    
    let totalMessages = 0;
    const uniqueSessions = new Set();
    
    summariesSnapshot.forEach(doc => {
      const data = doc.data();
      totalMessages += data.messageCount || 0;
      uniqueSessions.add(data.sessionId);
    });

    res.json({
      success: true,
      totalSummaries,
      totalSessions: uniqueSessions.size,
      avgMessagesPerSummary: totalSummaries > 0 ? totalMessages / totalSummaries : 0
    });
  } catch (error) {
    console.error('Error getting summary stats:', error);
    res.status(500).json({
      error: 'Failed to fetch summary statistics',
      message: error.message
    });
  }
});

/**
 * DELETE /api/admin/summaries/:summaryId
 * Delete a summary
 */
router.delete('/summaries/:summaryId', async (req, res) => {
  try {
    const { summaryId } = req.params;

    await db.collection('sessionSummaries').doc(summaryId).delete();

    res.json({
      success: true,
      message: 'Summary deleted successfully',
      summaryId
    });
  } catch (error) {
    console.error('Error deleting summary:', error);
    res.status(500).json({
      error: 'Failed to delete summary',
      message: error.message
    });
  }
});

// ==================== KNOWLEDGE BASE ENDPOINTS ====================

/**
 * GET /api/admin/kb
 * Get all knowledge base documents
 */
router.get('/kb', async (req, res) => {
  try {
    const documentsSnapshot = await db.collection('documents')
      .orderBy('uploadedAt', 'desc')
      .get();

    const documents = [];
    documentsSnapshot.forEach(doc => {
      documents.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      documents,
      count: documents.length
    });
  } catch (error) {
    console.error('Error getting KB documents:', error);
    res.status(500).json({
      error: 'Failed to fetch KB documents',
      message: error.message
    });
  }
});

/**
 * GET /api/admin/kb/stats
 * Get knowledge base statistics
 */
router.get('/kb/stats', async (req, res) => {
  try {
    const documentsSnapshot = await db.collection('documents').get();
    
    let totalSize = 0;
    let activeDocuments = 0;

    documentsSnapshot.forEach(doc => {
      const data = doc.data();
      totalSize += data.size || 0;
      if (data.status === 'active' || !data.status) {
        activeDocuments++;
      }
    });

    res.json({
      success: true,
      totalDocuments: documentsSnapshot.size,
      activeDocuments,
      totalSize,
      avgDocumentSize: documentsSnapshot.size > 0 ? totalSize / documentsSnapshot.size : 0
    });
  } catch (error) {
    console.error('Error getting KB stats:', error);
    res.status(500).json({
      error: 'Failed to fetch KB statistics',
      message: error.message
    });
  }
});

/**
 * POST /api/admin/kb/upload
 * Upload a new document to knowledge base
 */
router.post('/kb/upload', async (req, res) => {
  try {
    // This is a placeholder - actual implementation would involve:
    // 1. File upload handling (multer)
    // 2. Document processing (text extraction)
    // 3. Embedding generation
    // 4. Vector store insertion
    // 5. Metadata storage in Firestore

    res.json({
      success: true,
      message: 'Document upload endpoint - implement with multer and vector store integration',
      note: 'This requires additional setup for file handling and vector embeddings'
    });
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({
      error: 'Failed to upload document',
      message: error.message
    });
  }
});

/**
 * DELETE /api/admin/kb/:documentId
 * Delete a document from knowledge base
 */
router.delete('/kb/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;

    // Delete from Firestore
    await db.collection('documents').doc(documentId).delete();

    // TODO: Also delete from vector store

    res.json({
      success: true,
      message: 'Document deleted successfully',
      documentId
    });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({
      error: 'Failed to delete document',
      message: error.message
    });
  }
});

/**
 * POST /api/admin/kb/sync
 * Sync knowledge base (refresh embeddings, etc.)
 */
router.post('/kb/sync', async (req, res) => {
  try {
    // This is a placeholder - actual implementation would:
    // 1. Re-index all documents
    // 2. Update embeddings
    // 3. Sync with vector store

    res.json({
      success: true,
      message: 'KB sync endpoint - implement based on your vector store',
      note: 'This would trigger re-indexing of all documents'
    });
  } catch (error) {
    console.error('Error syncing KB:', error);
    res.status(500).json({
      error: 'Failed to sync KB',
      message: error.message
    });
  }
});

// ==================== SYSTEM ENDPOINTS ====================

/**
 * GET /api/admin/system/health
 * System health check
 */
router.get('/system/health', async (req, res) => {
  try {
    const health = {
      firestore: 'unknown',
      evaluations: 'unknown',
      summaries: 'unknown',
      kb: 'unknown'
    };

    // Check Firestore
    try {
      await db.collection('sessions').limit(1).get();
      health.firestore = 'healthy';
    } catch (error) {
      health.firestore = 'unhealthy';
    }

    // Check collections
    try {
      await db.collection('evaluations').limit(1).get();
      health.evaluations = 'healthy';
    } catch (error) {
      health.evaluations = 'unhealthy';
    }

    try {
      await db.collection('sessionSummaries').limit(1).get();
      health.summaries = 'healthy';
    } catch (error) {
      health.summaries = 'unhealthy';
    }

    try {
      await db.collection('documents').limit(1).get();
      health.kb = 'healthy';
    } catch (error) {
      health.kb = 'unhealthy';
    }

    const overallHealthy = Object.values(health).every(v => v === 'healthy');

    res.json({
      success: true,
      status: overallHealthy ? 'healthy' : 'degraded',
      components: health,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error checking system health:', error);
    res.status(500).json({
      error: 'Health check failed',
      message: error.message
    });
  }
});

/**
 * GET /api/admin/system/stats
 * Overall system statistics
 */
router.get('/system/stats', async (req, res) => {
  try {
    const [
      sessionsCount,
      messagesCount,
      evaluationsCount,
      summariesCount,
      documentsCount
    ] = await Promise.all([
      db.collection('sessions').count().get(),
      db.collection('messages').count().get(),
      db.collection('evaluations').count().get(),
      db.collection('sessionSummaries').count().get(),
      db.collection('documents').count().get()
    ]);

    res.json({
      success: true,
      stats: {
        sessions: sessionsCount.data().count,
        messages: messagesCount.data().count,
        evaluations: evaluationsCount.data().count,
        summaries: summariesCount.data().count,
        documents: documentsCount.data().count
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting system stats:', error);
    res.status(500).json({
      error: 'Failed to fetch system statistics',
      message: error.message
    });
  }
});

module.exports = router;
