import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  databasePath: path.resolve(
    backendRoot,
    process.env.DATABASE_PATH || './data/bharatdoc.db'
  ),
  uploadDir: path.resolve(
    backendRoot,
    process.env.UPLOAD_DIR || './uploads'
  ),
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB) || 20,
  sarvam: {
    apiKey: process.env.SARVAM_API_KEY || '',
    baseUrl: (process.env.SARVAM_API_BASE_URL || 'https://api.sarvam.ai').replace(/\/+$/, ''),
    ocrEndpoint: process.env.SARVAM_OCR_ENDPOINT || '/doc-ai/v1/job/parse',
    ocrPollIntervalMs: Number(process.env.SARVAM_OCR_POLL_INTERVAL_MS) || 2000,
    ocrPollTimeoutMs: Number(process.env.SARVAM_OCR_POLL_TIMEOUT_MS) || 120000,
    requestTimeoutMs: Number(process.env.SARVAM_REQUEST_TIMEOUT_MS) || 30000,
    llmModel: process.env.SARVAM_LLM_MODEL || 'sarvam-105b',
    ttsModel: process.env.SARVAM_TTS_MODEL || 'bulbul:v2',
  },
};
