import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';

fs.mkdirSync(env.uploadDir, { recursive: true });

const MAX_FILE_SIZE_BYTES = env.maxUploadSizeMb * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(env.uploadDir, { recursive: true });
    cb(null, env.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() === '.pdf' ? '.pdf' : '';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

function pdfFileFilter(_req, file, cb) {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';

  if (isPdfMime && isPdfExt) {
    return cb(null, true);
  }

  const error = new Error('Only PDF files (.pdf) are allowed.');
  error.statusCode = 400;
  return cb(error, false);
}

const upload = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

export const uploadSinglePdf = upload.single('file');

export function handleUploadError(err, _req, res, next) {
  if (!err) {
    return next();
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: {
          message: `File is too large. Maximum allowed size is ${env.maxUploadSizeMb} MB.`,
        },
      });
    }

    return res.status(400).json({
      success: false,
      error: {
        message: err.message || 'Invalid file upload request.',
      },
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      error: { message: err.message },
    });
  }

  return next(err);
}
