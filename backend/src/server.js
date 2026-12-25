import fs from 'node:fs';
import app from './app.js';
import { env } from './config/env.js';
import { initDatabase, closeDatabase } from './database/db.js';
import { logger } from './utils/logger.js';

// Ensure required runtime directories exist
fs.mkdirSync(env.uploadDir, { recursive: true });

// Initialize SQLite database & schema
initDatabase();

const server = app.listen(env.port, () => {
  logger.info(
    `BharatDoc AI backend running on http://localhost:${env.port} (${env.nodeEnv})`
  );
});

function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
