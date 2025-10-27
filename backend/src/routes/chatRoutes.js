/**
 * chatRoutes.js (UPDATED for Batch 3)
 * 
 * Changelog:
 * - Added /api/chat/evaluate endpoint for manual evaluation
 * - Added /api/chat/summarize endpoint for manual summarization
 * - Added /api/chat/voice endpoint for speech-to-text
 * - Added /api/chat/tts endpoint for text-to-speech generation
 * - Integrated auto-evaluation and auto-summarization in main chat endpoint
 * - Added error handling and validation for all new endpoints
 * 
 * New dependencies: evaluationService, summarizer, voiceService
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const vertexRAG = require('../services/vertexRAG');
const evaluationService = require('../services/evaluationService');
const summarizer = require('../services/summarizer');
const voiceService = require('../services/voiceService');
const db = require('../firestore');

// Configure multer for audio file uploads (voice mode)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid audio format. Supported: MP3, WAV, OGG, WebM'));
    }
  }
});

/**
 * POST /api/chat
 * Main chat endpoint dengan auto-evaluation dan auto-summarization
 */
router.post('/', async (req, res) => {
  try {
    const { message, sessionId, language = 'id', enableEvaluation = false } = req.body;

    if (!message || !sessionId) {
      return res.status(400).json({
        error: 'Missing required fields: message and sessionId'
      });
    }

    console.log(`Chat request - Session: ${sessionId}, Language: ${language}`);

    // Generate RAG response
    const response = await vertexRAG.generateResponse(message, sessionId, language);

    // Auto-evaluation (jika diaktifkan)
    let evaluationResult = null;
    if (enableEvaluation && response.sourceChunks && response.sourceChunks.length > 0) {
      try {
        const evaluation = await evaluationService.evaluateResponse(
          message,
          response.answer,
          response.sourceChunks
        );
        
        const evaluationId = await evaluationService.saveEvaluation(sessionId, evaluation);
        
        evaluationResult = {
          evaluationId,
          overallScore: evaluation.metrics.overall_score,
          grade: evaluation.grade
        };

        console.log(`Auto-evaluation completed: ${evaluation.grade} (${evaluation.metrics.overall_score.toFixed(2)})`);
      } catch (evalError) {
        console.error('Auto-evaluation failed:', evalError);
        // Don't fail the request if evaluation fails
      }
    }

    // Auto-summarization (background task)
    summarizer.autoSummarize(sessionId, language)
      .catch(err => console.error('Auto-summarization error:', err));

    // Send response
    res.json({
      success: true,
      answer: response.answer,
      sources: response.sources,
      sessionId,
      evaluation: evaluationResult,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in chat endpoint:', error);
    res.status(500).json({
      error: 'Failed to process chat request',
      message: error.message
    });
  }
});

/**
 * POST /api/chat/evaluate
 * Manual evaluation endpoint untuk mengevaluasi respons tertentu
 */
router.post('/evaluate', async (req, res) => {
  try {
    const { question, answer, sourceChunks, sessionId } = req.body;

    if (!question || !answer || !sessionId) {
      return res.status(400).json({
        error: 'Missing required fields: question, answer, sessionId'
      });
    }

    console.log(`Manual evaluation request for session: ${sessionId}`);

    // Perform evaluation
    const evaluation = await evaluationService.evaluateResponse(
      question,
      answer,
      sourceChunks || []
    );

    // Save to Firestore
    const evaluationId = await evaluationService.saveEvaluation(sessionId, evaluation);

    res.json({
      success: true,
      evaluationId,
      evaluation: {
        overallScore: evaluation.metrics.overall_score,
        grade: evaluation.grade,
        metrics: evaluation.metrics
      }
    });

  } catch (error) {
    console.error('Error in evaluate endpoint:', error);
    res.status(500).json({
      error: 'Failed to evaluate response',
      message: error.message
    });
  }
});

/**
 * GET /api/chat/evaluation/:sessionId
 * Get evaluation summary untuk satu session
 */
router.get('/evaluation/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const summary = await evaluationService.getSessionEvaluationSummary(sessionId);

    res.json({
      success: true,
      summary
    });

  } catch (error) {
    console.error('Error getting evaluation summary:', error);
    res.status(500).json({
      error: 'Failed to get evaluation summary',
      message: error.message
    });
  }
});

/**
 * POST /api/chat/summarize
 * Manual summarization endpoint
 */
router.post('/summarize', async (req, res) => {
  try {
    const { sessionId, language = 'id' } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        error: 'Missing required field: sessionId'
      });
    }

    console.log(`Manual summarization request for session: ${sessionId}`);

    const result = await summarizer.summarizeSession(sessionId, language);

    res.json(result);

  } catch (error) {
    console.error('Error in summarize endpoint:', error);
    res.status(500).json({
      error: 'Failed to summarize session',
      message: error.message
    });
  }
});

/**
 * GET /api/chat/summaries/:sessionId
 * Get all summaries untuk satu session
 */
router.get('/summaries/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const summaries = await summarizer.getSessionSummaries(sessionId);

    res.json({
      success: true,
      summaries,
      count: summaries.length
    });

  } catch (error) {
    console.error('Error getting summaries:', error);
    res.status(500).json({
      error: 'Failed to get summaries',
      message: error.message
    });
  }
});

/**
 * POST /api/chat/report
 * Generate comprehensive session report
 */
router.post('/report', async (req, res) => {
  try {
    const { sessionId, language = 'id' } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        error: 'Missing required field: sessionId'
      });
    }

    console.log(`Generating report for session: ${sessionId}`);

    const result = await summarizer.generateSessionReport(sessionId, language);

    res.json(result);

  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({
      error: 'Failed to generate report',
      message: error.message
    });
  }
});

/**
 * POST /api/chat/voice
 * Speech-to-Text endpoint untuk voice input
 */
router.post('/voice', upload.single('audio'), async (req, res) => {
  try {
    const { sessionId, language = 'id' } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        error: 'Missing required field: sessionId'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: 'No audio file uploaded'
      });
    }

    console.log(`Voice input - Session: ${sessionId}, Language: ${language}`);

    // Validate audio format
    const validation = voiceService.validateAudioFormat(req.file.buffer);
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Invalid audio format',
        format: validation.format
      });
    }

    // Process voice input
    const result = await voiceService.processVoiceInput(
      req.file.buffer,
      sessionId,
      language
    );

    res.json({
      success: true,
      transcript: result.transcript,
      confidence: result.confidence,
      language: result.language,
      interactionId: result.interactionId
    });

  } catch (error) {
    console.error('Error in voice endpoint:', error);
    res.status(500).json({
      error: 'Failed to process voice input',
      message: error.message
    });
  }
});

/**
 * POST /api/chat/tts
 * Text-to-Speech endpoint untuk generate audio response
 */
router.post('/tts', async (req, res) => {
  try {
    const { text, sessionId, language = 'id' } = req.body;

    if (!text || !sessionId) {
      return res.status(400).json({
        error: 'Missing required fields: text and sessionId'
      });
    }

    console.log(`TTS request - Session: ${sessionId}, Language: ${language}`);

    // Generate voice response
    const result = await voiceService.generateVoiceResponse(text, sessionId, language);

    res.json({
      success: true,
      audioUrl: result.audioUrl,
      fileName: result.fileName,
      language: result.language,
      interactionId: result.interactionId,
      audioSizeBytes: result.audioSizeBytes
    });

  } catch (error) {
    console.error('Error in TTS endpoint:', error);
    res.status(500).json({
      error: 'Failed to generate voice response',
      message: error.message
    });
  }
});

/**
 * GET /api/chat/voice-history/:sessionId
 * Get voice interaction history
 */
router.get('/voice-history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const history = await voiceService.getVoiceHistory(sessionId, limit);

    res.json({
      success: true,
      history,
      count: history.length
    });

  } catch (error) {
    console.error('Error getting voice history:', error);
    res.status(500).json({
      error: 'Failed to get voice history',
      message: error.message
    });
  }
});

/**
 * GET /api/chat/languages
 * Get supported languages untuk voice mode
 */
router.get('/languages', (req, res) => {
  try {
    const languages = voiceService.getSupportedLanguages();

    res.json({
      success: true,
      languages
    });

  } catch (error) {
    console.error('Error getting languages:', error);
    res.status(500).json({
      error: 'Failed to get supported languages',
      message: error.message
    });
  }
});

module.exports = router;
