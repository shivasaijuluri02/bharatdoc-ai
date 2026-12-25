import { getDatabase } from '../database/db.js';

export function getHealth(_req, res, next) {
  try {
    const db = getDatabase();
    const row = db.prepare('SELECT 1 AS ok').get();

    res.status(200).json({
      success: true,
      service: 'bharatdoc-ai-backend',
      status: 'ok',
      database: row?.ok === 1 ? 'connected' : 'unavailable',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}
