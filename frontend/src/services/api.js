/**
 * API client for communicating with the BharatDoc AI backend.
 * NOTE: Never store or send Sarvam AI API keys from the frontend.
 */

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return '/api';
  }
  // Remove trailing slashes and any duplicate /api suffixes, then append /api exactly once
  const withoutTrailing = trimmed.replace(/\/+$/, '');
  const withoutApi = withoutTrailing.replace(/(?:\/api)+$/i, '');
  return withoutApi ? `${withoutApi}/api` : '/api';
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export async function checkBackendHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return response.json();
}

export async function uploadPdfAndExtractText(file, language = 'en-IN') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('language', language);

  const response = await fetch(`${API_BASE_URL}/documents/upload`, {
    method: 'POST',
    body: formData,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.error?.message || `Upload failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export async function explainDocument(documentId, { language = 'te-IN', extractedText = '' } = {}) {
  const response = await fetch(`${API_BASE_URL}/documents/${documentId}/explain`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      language,
      extractedText,
    }),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.error?.message || `Explanation failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export async function generateExplanationAudio(documentId, { language, explanation }) {
  const response = await fetch(`${API_BASE_URL}/documents/${documentId}/tts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      language,
      explanation,
    }),
  });

  if (!response.ok) {
    let message = `Voice generation failed with status ${response.status}`;
    try {
      const payload = await response.json();
      if (payload?.error?.message) {
        message = payload.error.message;
      }
    } catch {
      // Non-JSON error response
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  return {
    blob,
    contentType: response.headers.get('Content-Type') || 'audio/wav',
    language: response.headers.get('X-TTS-Language') || language,
    model: response.headers.get('X-TTS-Model') || 'bulbul:v4-flash',
    chunks: Number(response.headers.get('X-TTS-Chunks')) || 1,
  };
}
