import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const TERMINAL_SUCCESS_STATES = new Set(['completed', 'partially_completed']);
const TERMINAL_FAILURE_STATES = new Set(['failed', 'rejected']);

function createServiceError(message, statusCode = 502) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getApiKey() {
  const apiKey = env.sarvam.apiKey?.trim();
  if (!apiKey || apiKey === 'your_sarvam_api_key_here') {
    throw createServiceError(
      'SARVAM_API_KEY is not configured in backend/.env. Add a valid Sarvam AI API key on the server.',
      503
    );
  }
  return apiKey;
}

function getParseUrl() {
  const configured = env.sarvam.ocrEndpoint || '/doc-ai/v1/job/parse';
  // Guard against legacy scaffold default '/doc-ai/parse'
  const endpoint = configured === '/doc-ai/parse' ? '/doc-ai/v1/job/parse' : configured;
  return `${env.sarvam.baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
}

function getJobUrl(jobId, suffix) {
  return `${env.sarvam.baseUrl}/doc-ai/v1/job/${encodeURIComponent(jobId)}/${suffix}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readErrorMessage(response, fallback) {
  const raw = await response.text().catch(() => '');
  if (!raw) {
    return `${fallback} (HTTP ${response.status})`;
  }
  try {
    const parsed = JSON.parse(raw);
    const detail =
      parsed?.error?.message ||
      parsed?.detail ||
      parsed?.message ||
      raw;
    return `${fallback} (HTTP ${response.status}): ${detail}`;
  } catch {
    return `${fallback} (HTTP ${response.status}): ${raw.slice(0, 300)}`;
  }
}

async function submitParseJob(filePath, originalName, language, apiKey) {
  const fileBuffer = await fs.readFile(filePath);
  const fileBlob = new Blob([fileBuffer], { type: 'application/pdf' });

  const formData = new FormData();
  formData.append('file', fileBlob, originalName || path.basename(filePath));
  formData.append('language', language);
  formData.append('output_format', 'md');

  const response = await fetch(getParseUrl(), {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey,
    },
    body: formData,
    signal: AbortSignal.timeout(env.sarvam.requestTimeoutMs),
  });

  if (!response.ok) {
    const status = response.status === 401 || response.status === 403 ? 502 : response.status;
    throw createServiceError(
      await readErrorMessage(response, 'Failed to submit document to Sarvam Document AI'),
      status
    );
  }

  const payload = await response.json();
  const jobId = payload?.job_id || payload?.jobId;
  if (!jobId) {
    throw createServiceError('Sarvam Document AI did not return a job_id.', 502);
  }

  logger.info(`Sarvam Document AI job submitted: ${jobId} (status: ${payload?.status || 'pending'})`);
  return {
    jobId,
    initialStatus: payload?.status || 'pending',
  };
}

async function pollJobStatus(jobId, apiKey) {
  const deadline = Date.now() + env.sarvam.ocrPollTimeoutMs;
  const pollInterval = env.sarvam.ocrPollIntervalMs;
  const statusUrl = getJobUrl(jobId, 'status');

  while (Date.now() < deadline) {
    const response = await fetch(statusUrl, {
      method: 'GET',
      headers: {
        'api-subscription-key': apiKey,
      },
      signal: AbortSignal.timeout(env.sarvam.requestTimeoutMs),
    });

    if (!response.ok) {
      throw createServiceError(
        await readErrorMessage(response, `Failed to check status for OCR job ${jobId}`),
        502
      );
    }

    const statusData = await response.json();
    const state = String(statusData?.status || statusData?.job_state || '').toLowerCase();

    if (TERMINAL_SUCCESS_STATES.has(state)) {
      logger.info(`Sarvam Document AI job ${jobId} finished with status: ${state}`);
      return { status: state, usage: statusData?.usage || null };
    }

    if (TERMINAL_FAILURE_STATES.has(state)) {
      const reason =
        statusData?.error_message ||
        statusData?.error?.message ||
        statusData?.message ||
        'Unknown job failure';
      throw createServiceError(`Sarvam Document AI job ${jobId} ${state}: ${reason}`, 502);
    }

    await sleep(pollInterval);
  }

  throw createServiceError(
    `Sarvam Document AI job ${jobId} timed out after ${Math.round(env.sarvam.ocrPollTimeoutMs / 1000)} seconds.`,
    504
  );
}

function extractReadableText(resultsPayload) {
  if (typeof resultsPayload === 'string') {
    return resultsPayload.trim();
  }

  if (Array.isArray(resultsPayload?.documents) && resultsPayload.documents.length > 0) {
    const pageSections = [];

    for (const doc of resultsPayload.documents) {
      const pages = Array.isArray(doc?.pages) ? doc.pages : [];
      for (const page of pages) {
        const rawBlocks = Array.isArray(page?.blocks)
          ? page.blocks
          : Array.isArray(page?.text_blocks)
            ? page.text_blocks
            : [];
        const blocks = [...rawBlocks];
        blocks.sort((a, b) => (a?.reading_order ?? 0) - (b?.reading_order ?? 0));

        const lines = blocks
          .map((block) => (typeof block?.text === 'string' ? block.text.trim() : ''))
          .filter(Boolean);

        const pageNumber = page?.page_num ?? page?.page_number;
        if (lines.length > 0) {
          const pageLabel = pageNumber ? `--- Page ${pageNumber} ---\n` : '';
          pageSections.push(`${pageLabel}${lines.join('\n\n')}`);
        } else if (typeof page?.text === 'string' && page.text.trim()) {
          const pageLabel = pageNumber ? `--- Page ${pageNumber} ---\n` : '';
          pageSections.push(`${pageLabel}${page.text.trim()}`);
        }
      }
    }

    if (pageSections.length > 0) {
      return pageSections.join('\n\n').trim();
    }
  }

  if (typeof resultsPayload?.markdown === 'string' && resultsPayload.markdown.trim()) {
    return resultsPayload.markdown.trim();
  }
  if (typeof resultsPayload?.text === 'string' && resultsPayload.text.trim()) {
    return resultsPayload.text.trim();
  }
  if (typeof resultsPayload?.content === 'string' && resultsPayload.content.trim()) {
    return resultsPayload.content.trim();
  }

  return '';
}

async function fetchJobResults(jobId, apiKey) {
  const resultsUrl = `${getJobUrl(jobId, 'results')}?format=json`;
  const response = await fetch(resultsUrl, {
    method: 'GET',
    headers: {
      'api-subscription-key': apiKey,
    },
    signal: AbortSignal.timeout(env.sarvam.requestTimeoutMs),
  });

  if (!response.ok) {
    throw createServiceError(
      await readErrorMessage(response, `Failed to retrieve results for OCR job ${jobId}`),
      502
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  const extractedText = extractReadableText(payload);

  return {
    extractedText,
    usage: typeof payload === 'object' ? payload?.usage || null : null,
  };
}

/**
 * Extracts text from a PDF using Sarvam Document AI's async workflow:
 * 1. POST /doc-ai/v1/job/parse
 * 2. GET  /doc-ai/v1/job/{job_id}/status (poll until terminal state)
 * 3. GET  /doc-ai/v1/job/{job_id}/results?format=json
 */
export async function extractTextFromDocument(filePath, options = {}) {
  const language = options.language || 'en-IN';
  const originalName = options.originalName || path.basename(filePath);
  const apiKey = getApiKey();

  try {
    const { jobId } = await submitParseJob(filePath, originalName, language, apiKey);
    const { status, usage: statusUsage } = await pollJobStatus(jobId, apiKey);
    const { extractedText, usage: resultUsage } = await fetchJobResults(jobId, apiKey);

    return {
      jobId,
      status,
      language,
      usage: resultUsage || statusUsage || null,
      extractedText,
    };
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw createServiceError('Request to Sarvam Document AI timed out.', 504);
    }
    throw error;
  }
}
