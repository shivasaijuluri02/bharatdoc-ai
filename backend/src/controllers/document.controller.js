import fs from 'node:fs/promises';
import { getDatabase } from '../database/db.js';
import { extractTextFromDocument } from '../services/sarvamOcr.service.js';
import {
  explainDocument,
  getSupportedLanguageInfo,
} from '../services/sarvamExplain.service.js';
import {
  buildNarrationText,
  isSupportedTtsLanguage,
  synthesizeVoice,
} from '../services/bulbulTts.service.js';
import { logger } from '../utils/logger.js';

const PDF_MAGIC_BYTES = '%PDF-';

async function hasPdfMagicHeader(filePath) {
  const handle = await fs.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(PDF_MAGIC_BYTES.length);
    const { bytesRead } = await handle.read(buffer, 0, PDF_MAGIC_BYTES.length, 0);
    return bytesRead === PDF_MAGIC_BYTES.length && buffer.toString('ascii') === PDF_MAGIC_BYTES;
  } finally {
    await handle.close();
  }
}

async function cleanupFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      logger.warn(`Failed to clean up temporary file ${filePath}: ${error.message}`);
    }
  }
}

export async function uploadAndExtractDocument(req, res, next) {
  const file = req.file;

  if (!file) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Please attach a PDF file using the "file" field.',
      },
    });
  }

  const language = typeof req.body?.language === 'string' && req.body.language.trim()
    ? req.body.language.trim()
    : 'en-IN';
  const db = getDatabase();
  let documentId = null;

  try {
    const isRealPdf = await hasPdfMagicHeader(file.path);
    if (!isRealPdf) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'The uploaded file is not a valid PDF document.',
        },
      });
    }

    const insertResult = db
      .prepare(
        `INSERT INTO documents (
          original_name, mime_type, file_path, file_size, category, preferred_language, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        file.originalname,
        file.mimetype,
        file.filename,
        file.size,
        req.body?.category || 'general',
        language,
        'processing'
      );

    documentId = Number(insertResult.lastInsertRowid);

    const ocrResult = await extractTextFromDocument(file.path, {
      language,
      originalName: file.originalname,
    });

    db.prepare(
      `UPDATE documents
       SET extracted_text = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(ocrResult.extractedText, 'ocr_completed', documentId);

    return res.status(200).json({
      success: true,
      data: {
        documentId,
        jobId: ocrResult.jobId,
        fileName: file.originalname,
        fileSize: file.size,
        language: ocrResult.language,
        status: ocrResult.status,
        usage: ocrResult.usage,
        extractedText: ocrResult.extractedText,
      },
    });
  } catch (error) {
    if (documentId !== null) {
      db.prepare(
        `UPDATE documents
         SET status = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      ).run('ocr_failed', documentId);
    }
    return next(error);
  } finally {
    await cleanupFile(file.path);
  }
}

export async function explainDocumentById(req, res, next) {
  const documentId = Number(req.params.id);
  if (!Number.isInteger(documentId) || documentId <= 0) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Invalid document ID.',
      },
    });
  }

  const language =
    typeof req.body?.language === 'string' && req.body.language.trim()
      ? req.body.language.trim()
      : 'te-IN';

  if (!getSupportedLanguageInfo(language)) {
    return res.status(400).json({
      success: false,
      error: {
        message:
          'Unsupported language. Choose Telugu (te-IN), Hindi (hi-IN), Tamil (ta-IN), Kannada (kn-IN), or Malayalam (ml-IN).',
      },
    });
  }

  const db = getDatabase();

  try {
    const doc = db
      .prepare('SELECT id, category, extracted_text FROM documents WHERE id = ?')
      .get(documentId);

    if (!doc) {
      return res.status(404).json({
        success: false,
        error: {
          message: `Document ${documentId} was not found.`,
        },
      });
    }

    const bodyText =
      typeof req.body?.extractedText === 'string' ? req.body.extractedText.trim() : '';
    const extractedText = bodyText || (doc.extracted_text || '').trim();

    if (!extractedText) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'No extracted OCR text is available for this document.',
        },
      });
    }

    const result = await explainDocument(extractedText, {
      language,
      category: doc.category || 'general',
    });

    db.prepare(
      `UPDATE documents
       SET preferred_language = ?, explanation = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(language, JSON.stringify(result.explanation), 'explained', documentId);

    return res.status(200).json({
      success: true,
      data: {
        documentId,
        language: result.language,
        languageName: result.languageName,
        model: result.model,
        explanation: result.explanation,
        usage: result.usage,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function generateDocumentAudioById(req, res, next) {
  const documentId = Number(req.params.id);
  if (!Number.isInteger(documentId) || documentId <= 0) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Invalid document ID.',
      },
    });
  }

  const db = getDatabase();

  try {
    const doc = db
      .prepare('SELECT id, preferred_language, explanation FROM documents WHERE id = ?')
      .get(documentId);

    if (!doc) {
      return res.status(404).json({
        success: false,
        error: {
          message: `Document ${documentId} was not found.`,
        },
      });
    }

    const language =
      typeof req.body?.language === 'string' && req.body.language.trim()
        ? req.body.language.trim()
        : doc.preferred_language || 'te-IN';

    if (!isSupportedTtsLanguage(language)) {
      return res.status(400).json({
        success: false,
        error: {
          message:
            'Unsupported language. Choose Telugu (te-IN), Hindi (hi-IN), Tamil (ta-IN), Kannada (kn-IN), or Malayalam (ml-IN).',
        },
      });
    }

    // Reuse existing explanation from request body or SQLite — never regenerate via LLM
    let explanationObj = req.body?.explanation || null;
    if (!explanationObj && doc.explanation) {
      try {
        explanationObj = JSON.parse(doc.explanation);
      } catch {
        explanationObj = doc.explanation;
      }
    }

    const narrationText = buildNarrationText(explanationObj, language);
    if (!narrationText) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'No explanation is available yet. Generate an explanation before requesting audio.',
        },
      });
    }

    const ttsResult = await synthesizeVoice(narrationText, { language });

    res.setHeader('Content-Type', ttsResult.contentType);
    res.setHeader('Content-Length', String(ttsResult.audioBuffer.length));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-TTS-Language', ttsResult.language);
    res.setHeader('X-TTS-Model', ttsResult.model);
    res.setHeader('X-TTS-Chunks', String(ttsResult.chunksCount));

    return res.status(200).send(ttsResult.audioBuffer);
  } catch (error) {
    return next(error);
  }
}
