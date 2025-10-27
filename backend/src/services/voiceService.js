/**
 * voiceService.js
 * 
 * Service untuk menangani interaksi suara (voice mode):
 * - Speech-to-Text (STT): Konversi audio input ke teks
 * - Text-to-Speech (TTS): Konversi teks respons ke audio
 * 
 * Support 4 bahasa: ID (Indonesia), EN (English), KO (Korean), JA (Japanese)
 * Audio output disimpan ke GCS (voice_responses/ folder)
 * 
 * Dependencies: @google-cloud/speech, @google-cloud/text-to-speech, @google-cloud/storage
 */

const speech = require('@google-cloud/speech');
const textToSpeech = require('@google-cloud/text-to-speech');
const { Storage } = require('@google-cloud/storage');
const db = require('../firestore');

class VoiceService {
  constructor() {
    // Initialize Speech-to-Text client
    this.speechClient = new speech.SpeechClient({
      projectId: process.env.GCP_PROJECT_ID
    });

    // Initialize Text-to-Speech client
    this.ttsClient = new textToSpeech.TextToSpeechClient({
      projectId: process.env.GCP_PROJECT_ID
    });

    // Initialize Cloud Storage
    this.storage = new Storage({
      projectId: process.env.GCP_PROJECT_ID
    });

    this.bucketName = process.env.GCS_BUCKET_NAME || 'rag-storage-bucket';

    // Language configurations
    this.languageConfigs = {
      id: {
        sttCode: 'id-ID',
        ttsCode: 'id-ID',
        voiceName: 'id-ID-Wavenet-A',
        displayName: 'Indonesian'
      },
      en: {
        sttCode: 'en-US',
        ttsCode: 'en-US',
        voiceName: 'en-US-Wavenet-D',
        displayName: 'English'
      },
      ko: {
        sttCode: 'ko-KR',
        ttsCode: 'ko-KR',
        voiceName: 'ko-KR-Wavenet-A',
        displayName: 'Korean'
      },
      ja: {
        sttCode: 'ja-JP',
        ttsCode: 'ja-JP',
        voiceName: 'ja-JP-Wavenet-A',
        displayName: 'Japanese'
      }
    };
  }

  /**
   * Speech-to-Text: Konversi audio ke teks
   * 
   * @param {Buffer} audioBuffer - Audio file buffer
   * @param {string} language - Language code (id, en, ko, ja)
   * @returns {Promise<Object>} - { transcript, confidence, language }
   */
  async speechToText(audioBuffer, language = 'id') {
    try {
      const langConfig = this.languageConfigs[language] || this.languageConfigs.id;

      console.log(`Starting STT for language: ${langConfig.displayName}`);

      // Konfigurasi request untuk Speech-to-Text API
      const audio = {
        content: audioBuffer.toString('base64')
      };

      const config = {
        encoding: 'LINEAR16', // Adjust sesuai format audio
        sampleRateHertz: 16000,
        languageCode: langConfig.sttCode,
        enableAutomaticPunctuation: true,
        model: 'latest_long', // Model terbaik untuk akurasi tinggi
        useEnhanced: true
      };

      const request = {
        audio: audio,
        config: config
      };

      // Jalankan recognition
      const [response] = await this.speechClient.recognize(request);
      
      if (!response.results || response.results.length === 0) {
        throw new Error('No speech detected in audio');
      }

      // Ambil transkrip dengan confidence tertinggi
      const transcription = response.results
        .map(result => result.alternatives[0])
        .filter(alt => alt.transcript)
        .map(alt => ({
          transcript: alt.transcript,
          confidence: alt.confidence || 0
        }));

      const fullTranscript = transcription.map(t => t.transcript).join(' ');
      const avgConfidence = transcription.reduce((sum, t) => sum + t.confidence, 0) / transcription.length;

      console.log(`STT completed: "${fullTranscript}" (confidence: ${avgConfidence.toFixed(2)})`);

      return {
        transcript: fullTranscript,
        confidence: avgConfidence,
        language: langConfig.displayName,
        languageCode: language
      };
    } catch (error) {
      console.error('Error in Speech-to-Text:', error);
      throw error;
    }
  }

  /**
   * Text-to-Speech: Konversi teks ke audio
   * 
   * @param {string} text - Text to convert
   * @param {string} language - Language code (id, en, ko, ja)
   * @returns {Promise<Object>} - { audioBuffer, gcsUrl, fileName }
   */
  async textToSpeech(text, language = 'id') {
    try {
      const langConfig = this.languageConfigs[language] || this.languageConfigs.id;

      console.log(`Starting TTS for language: ${langConfig.displayName}`);

      // Konfigurasi request untuk Text-to-Speech API
      const request = {
        input: { text: text },
        voice: {
          languageCode: langConfig.ttsCode,
          name: langConfig.voiceName,
          ssmlGender: 'NEUTRAL'
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: 1.0,
          pitch: 0.0,
          volumeGainDb: 0.0
        }
      };

      // Generate audio
      const [response] = await this.ttsClient.synthesizeSpeech(request);

      if (!response.audioContent) {
        throw new Error('Failed to generate audio content');
      }

      const audioBuffer = Buffer.from(response.audioContent);

      console.log(`TTS completed: ${audioBuffer.length} bytes generated`);

      return {
        audioBuffer,
        language: langConfig.displayName,
        languageCode: language
      };
    } catch (error) {
      console.error('Error in Text-to-Speech:', error);
      throw error;
    }
  }

  /**
   * Upload audio file ke GCS
   */
  async uploadAudioToGCS(audioBuffer, sessionId, language, type = 'response') {
    try {
      const bucket = this.storage.bucket(this.bucketName);
      const timestamp = Date.now();
      const fileName = `voice_${type}s/${sessionId}_${language}_${timestamp}.mp3`;
      const file = bucket.file(fileName);

      await file.save(audioBuffer, {
        contentType: 'audio/mpeg',
        metadata: {
          sessionId,
          language,
          type,
          timestamp: new Date().toISOString()
        }
      });

      // Generate signed URL (valid for 7 days)
      const [signedUrl] = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      console.log('Audio uploaded to GCS:', fileName);

      return {
        fileName,
        publicUrl: `https://storage.googleapis.com/${this.bucketName}/${fileName}`,
        signedUrl
      };
    } catch (error) {
      console.error('Error uploading audio to GCS:', error);
      throw error;
    }
  }

  /**
   * Simpan metadata voice interaction ke Firestore
   */
  async saveVoiceInteraction(sessionId, data) {
    try {
      const voiceRef = db.collection('voiceInteractions').doc();

      const interactionData = {
        sessionId,
        ...data,
        createdAt: new Date()
      };

      await voiceRef.set(interactionData);

      console.log('Voice interaction saved to Firestore:', voiceRef.id);

      return {
        id: voiceRef.id,
        ...interactionData
      };
    } catch (error) {
      console.error('Error saving voice interaction:', error);
      throw error;
    }
  }

  /**
   * Process voice input: STT + simpan metadata
   */
  async processVoiceInput(audioBuffer, sessionId, language = 'id') {
    try {
      console.log(`Processing voice input for session ${sessionId}...`);

      // Convert speech to text
      const sttResult = await this.speechToText(audioBuffer, language);

      // Upload audio input ke GCS (optional, untuk logging)
      const gcsInfo = await this.uploadAudioToGCS(
        audioBuffer,
        sessionId,
        language,
        'input'
      );

      // Simpan metadata ke Firestore
      const interaction = await this.saveVoiceInteraction(sessionId, {
        type: 'input',
        transcript: sttResult.transcript,
        confidence: sttResult.confidence,
        language: sttResult.language,
        languageCode: sttResult.languageCode,
        gcsFileName: gcsInfo.fileName,
        gcsUrl: gcsInfo.signedUrl
      });

      return {
        success: true,
        transcript: sttResult.transcript,
        confidence: sttResult.confidence,
        language: sttResult.language,
        interactionId: interaction.id
      };
    } catch (error) {
      console.error('Error processing voice input:', error);
      throw error;
    }
  }

  /**
   * Generate voice response: TTS + upload + simpan metadata
   */
  async generateVoiceResponse(text, sessionId, language = 'id') {
    try {
      console.log(`Generating voice response for session ${sessionId}...`);

      // Convert text to speech
      const ttsResult = await this.textToSpeech(text, language);

      // Upload audio ke GCS
      const gcsInfo = await this.uploadAudioToGCS(
        ttsResult.audioBuffer,
        sessionId,
        language,
        'response'
      );

      // Simpan metadata ke Firestore
      const interaction = await this.saveVoiceInteraction(sessionId, {
        type: 'response',
        text: text,
        language: ttsResult.language,
        languageCode: ttsResult.languageCode,
        gcsFileName: gcsInfo.fileName,
        gcsUrl: gcsInfo.signedUrl,
        audioSizeBytes: ttsResult.audioBuffer.length
      });

      return {
        success: true,
        audioUrl: gcsInfo.signedUrl,
        fileName: gcsInfo.fileName,
        language: ttsResult.language,
        interactionId: interaction.id,
        audioSizeBytes: ttsResult.audioBuffer.length
      };
    } catch (error) {
      console.error('Error generating voice response:', error);
      throw error;
    }
  }

  /**
   * Get voice interaction history untuk satu session
   */
  async getVoiceHistory(sessionId, limit = 50) {
    try {
      const interactionsSnapshot = await db.collection('voiceInteractions')
        .where('sessionId', '==', sessionId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();

      const interactions = [];
      interactionsSnapshot.forEach(doc => {
        interactions.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return interactions;
    } catch (error) {
      console.error('Error getting voice history:', error);
      throw error;
    }
  }

  /**
   * Validate audio format
   * Memastikan audio dalam format yang didukung
   */
  validateAudioFormat(buffer) {
    // Check file signature untuk MP3, WAV, etc
    const signatures = {
      mp3: [0xFF, 0xFB], // MP3
      wav: [0x52, 0x49, 0x46, 0x46], // RIFF (WAV)
      ogg: [0x4F, 0x67, 0x67, 0x53] // OggS
    };

    for (const [format, signature] of Object.entries(signatures)) {
      let matches = true;
      for (let i = 0; i < signature.length; i++) {
        if (buffer[i] !== signature[i]) {
          matches = false;
          break;
        }
      }
      if (matches) {
        return { valid: true, format };
      }
    }

    return { valid: false, format: 'unknown' };
  }

  /**
   * Get supported languages info
   */
  getSupportedLanguages() {
    return Object.entries(this.languageConfigs).map(([code, config]) => ({
      code,
      name: config.displayName,
      sttSupported: true,
      ttsSupported: true,
      voiceName: config.voiceName
    }));
  }
}

module.exports = new VoiceService();
