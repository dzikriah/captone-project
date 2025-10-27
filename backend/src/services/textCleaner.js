import logger from '../config/logger.js';

/**
 * Universal PDF Text Cleaner Service
 * Membersihkan teks hasil ekstraksi PDF dengan berbagai tipe layout
 */

/**
 * Deteksi dan hapus header/footer berulang
 * Algoritme: Cari pola teks yang muncul di >70% halaman
 */
const removeHeaderFooter = (text) => {
  try {
    const lines = text.split('\n');
    const lineFrequency = new Map();
    
    // Hitung frekuensi setiap baris
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.length > 0 && trimmed.length < 100) {
        lineFrequency.set(trimmed, (lineFrequency.get(trimmed) || 0) + 1);
      }
    });

    // Deteksi header/footer (muncul >70% dari total baris unik)
    const totalLines = lines.length;
    const headerFooterPatterns = [];
    
    for (const [line, freq] of lineFrequency.entries()) {
      if (freq / totalLines > 0.7) {
        headerFooterPatterns.push(line);
      }
    }

    // Hapus header/footer yang terdeteksi
    let cleanedText = text;
    headerFooterPatterns.forEach((pattern) => {
      const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      cleanedText = cleanedText.replace(regex, '');
    });

    return cleanedText;
  } catch (error) {
    logger.error('Error removeHeaderFooter', { error: error.message });
    return text; // Return original jika error
  }
};

/**
 * Bersihkan OCR artifacts dan karakter acak
 */
const cleanOCRArtifacts = (text) => {
  try {
    const ocrArtifacts = ['¬', 'ﬁ', 'ﬂ', 'ﬀ', '�', '◦', '●', '○'];
    
    let cleanedText = text;
    
    // Hapus karakter OCR artifacts
    ocrArtifacts.forEach((char) => {
      cleanedText = cleanedText.replace(new RegExp(char, 'g'), '');
    });

    // Gabungkan kata yang terpotong oleh OCR
    cleanedText = cleanedText.replace(/(\w+)-\s*\n\s*(\w+)/g, '$1$2');

    return cleanedText;
  } catch (error) {
    logger.error('Error cleanOCRArtifacts', { error: error.message });
    return text;
  }
};

/**
 * Normalisasi list dan bullet points
 */
const normalizeListItems = (text) => {
  try {
    let normalized = text.replace(/[•▪▸▹►▻⦿⦾]/g, '-');
    normalized = normalized.replace(/^\s*(\d+)\.\s+/gm, '- ');
    return normalized;
  } catch (error) {
    logger.error('Error normalizeListItems', { error: error.message });
    return text;
  }
};

/**
 * Gabungkan kata yang terpotong oleh line-break
 */
const mergeHyphenatedWords = (text) => {
  try {
    return text.replace(/(\w+)-\s*[\n\r]+\s*(\w+)/g, '$1$2');
  } catch (error) {
    logger.error('Error mergeHyphenatedWords', { error: error.message });
    return text;
  }
};

/**
 * Normalisasi whitespace dan newline
 */
const normalizeWhitespace = (text) => {
  try {
    let normalized = text.replace(/[ \t]+/g, ' ');
    normalized = normalized.replace(/\n{3,}/g, '\n\n');
    normalized = normalized.split('\n').map(line => line.trim()).join('\n');
    return normalized;
  } catch (error) {
    logger.error('Error normalizeWhitespace', { error: error.message });
    return text;
  }
};

/**
 * Flatten tabel horizontal menjadi kalimat terpisah
 */
const flattenTables = (text) => {
  try {
    const tablePattern = /(\|[^\n]+\|[\n\r]){2,}/g;
    
    let flattened = text.replace(tablePattern, (match) => {
      return match
        .split('\n')
        .map(row => row.replace(/\|/g, ' ').trim())
        .filter(row => row.length > 0)
        .join('. ') + '.\n\n';
    });
    
    return flattened;
  } catch (error) {
    logger.error('Error flattenTables', { error: error.message });
    return text;
  }
};

/**
 * Split teks menjadi paragraf-paragraf (text blocks)
 */
const splitIntoBlocks = (text) => {
  try {
    const paragraphs = text
      .split('\n\n')
      .map(para => para.trim())
      .filter(para => para.length > 50);
    
    return paragraphs;
  } catch (error) {
    logger.error('Error splitIntoBlocks', { error: error.message });
    return [text];
  }
};

/**
 * Main cleaning function dengan comprehensive error handling
 */
export const cleanText = (rawText) => {
  try {
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('Input harus berupa string non-empty');
    }

    const originalLength = rawText.length;
    
    // Pipeline cleaning
    let cleanedText = normalizeWhitespace(rawText);
    cleanedText = removeHeaderFooter(cleanedText);
    cleanedText = cleanOCRArtifacts(cleanedText);
    cleanedText = mergeHyphenatedWords(cleanedText);
    cleanedText = normalizeListItems(cleanedText);
    cleanedText = flattenTables(cleanedText);
    cleanedText = normalizeWhitespace(cleanedText);
    
    const textBlocks = splitIntoBlocks(cleanedText);
    
    const stats = {
      originalLength,
      cleanedLength: cleanedText.length,
      reductionRatio: ((originalLength - cleanedText.length) / originalLength * 100).toFixed(2) + '%',
      paragraphCount: textBlocks.length,
    };
    
    logger.info('Text cleaning berhasil', stats);
    
    return {
      cleanedText,
      textBlocks,
      stats,
    };
  } catch (error) {
    logger.error('Error saat cleaning text', {
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

export default { cleanText };
