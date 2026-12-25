import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const TTS_MODEL = 'bulbul:v4-flash';
const DEFAULT_SPEAKER = 'shubh_enhi_ads';
const DEFAULT_SAMPLE_RATE = 22050;
const MAX_CHUNK_CHARS = 2000; // Safe margin below Sarvam REST 2,500-char limit

const SUPPORTED_TTS_LANGUAGES = new Set([
  'te-IN',
  'hi-IN',
  'ta-IN',
  'kn-IN',
  'ml-IN',
]);

const SECTION_LABELS = {
  'te-IN': {
    summary: 'సారాంశం',
    points: 'ముఖ్య అంశాలు',
    dates: 'ముఖ్యమైన తేదీలు మరియు గడువులు',
    amounts: 'ముఖ్యమైన మొత్తాలు',
    actions: 'చేయాల్సిన పనులు',
    warnings: 'హెచ్చరికలు',
    disclaimer: 'గమనిక',
  },
  'hi-IN': {
    summary: 'सारांश',
    points: 'मुख्य बिंदु',
    dates: 'महत्वपूर्ण तिथियाँ और अंतिम तिथियाँ',
    amounts: 'महत्वपूर्ण राशियाँ',
    actions: 'आवश्यक कदम',
    warnings: 'चेतावनियाँ',
    disclaimer: 'अस्वीकरण',
  },
  'ta-IN': {
    summary: 'சுருக்கம்',
    points: 'முக்கிய அம்சங்கள்',
    dates: 'முக்கிய தேதிகள் மற்றும் காலக்கெடு',
    amounts: 'முக்கிய தொகைகள்',
    actions: 'செய்ய வேண்டியவை',
    warnings: 'எச்சரிக்கைகள்',
    disclaimer: 'குறிப்பு',
  },
  'kn-IN': {
    summary: 'ಸಾರಾಂಶ',
    points: 'ಪ್ರಮುಖ ಅಂಶಗಳು',
    dates: 'ಪ್ರಮುಖ ದಿನಾಂಕಗಳು ಮತ್ತು ಗಡುವುಗಳು',
    amounts: 'ಪ್ರಮುಖ ಮೊತ್ತಗಳು',
    actions: 'ಅಗತ್ಯ ಕ್ರಮಗಳು',
    warnings: 'ಎಚ್ಚರಿಕೆಗಳು',
    disclaimer: 'ಸೂಚನೆ',
  },
  'ml-IN': {
    summary: 'സംഗ്രഹം',
    points: 'പ്രധാന കാര്യങ്ങൾ',
    dates: 'പ്രധാന തീയതികളും സമയപരിധികളും',
    amounts: 'പ്രധാന തുകകൾ',
    actions: 'ചെയ്യേണ്ട കാര്യങ്ങൾ',
    warnings: 'മുന്നറിയിപ്പുകൾ',
    disclaimer: 'കുറിപ്പ്',
  },
};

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

function getTtsUrl() {
  return `${env.sarvam.baseUrl}/text-to-speech`;
}

export function isSupportedTtsLanguage(language) {
  return SUPPORTED_TTS_LANGUAGES.has(language);
}

/**
 * Converts a structured explanation object into clean, natural narration text
 * in the selected Indian language without regenerating anything via LLM.
 */
export function buildNarrationText(explanation, language = 'te-IN') {
  if (typeof explanation === 'string') {
    return explanation.trim();
  }
  if (!explanation || typeof explanation !== 'object') {
    return '';
  }

  const labels = SECTION_LABELS[language] || SECTION_LABELS['hi-IN'];
  const parts = [];

  if (explanation.simpleSummary?.trim()) {
    parts.push(`${labels.summary}. ${explanation.simpleSummary.trim()}`);
  }
  if (Array.isArray(explanation.importantPoints) && explanation.importantPoints.length > 0) {
    parts.push(`${labels.points}. ${explanation.importantPoints.join('. ')}`);
  }
  if (
    Array.isArray(explanation.importantDatesAndDeadlines) &&
    explanation.importantDatesAndDeadlines.length > 0
  ) {
    parts.push(`${labels.dates}. ${explanation.importantDatesAndDeadlines.join('. ')}`);
  }
  if (Array.isArray(explanation.importantAmounts) && explanation.importantAmounts.length > 0) {
    parts.push(`${labels.amounts}. ${explanation.importantAmounts.join('. ')}`);
  }
  if (Array.isArray(explanation.requiredActions) && explanation.requiredActions.length > 0) {
    parts.push(`${labels.actions}. ${explanation.requiredActions.join('. ')}`);
  }
  if (Array.isArray(explanation.warnings) && explanation.warnings.length > 0) {
    parts.push(`${labels.warnings}. ${explanation.warnings.join('. ')}`);
  }
  if (explanation.disclaimer?.trim()) {
    parts.push(`${labels.disclaimer}. ${explanation.disclaimer.trim()}`);
  }

  return parts.join('\n\n').trim();
}

/**
 * Splits long text into chunks under maxChars, preferring sentence/word boundaries.
 */
export function splitTextIntoChunks(text, maxChars = MAX_CHUNK_CHARS) {
  const normalized = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  // Split by sentence-ending punctuation (including Devanagari danda) or newlines
  const segments = normalized
    .split(/(?<=[.!?।|\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];
  let current = '';

  for (const segment of segments) {
    if (segment.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      // Fallback: split oversized segment on word boundaries
      const words = segment.split(/\s+/);
      let wordChunk = '';
      for (const word of words) {
        if (word.length > maxChars) {
          if (wordChunk) {
            chunks.push(wordChunk.trim());
            wordChunk = '';
          }
          for (let i = 0; i < word.length; i += maxChars) {
            chunks.push(word.slice(i, i + maxChars));
          }
        } else if ((wordChunk + ' ' + word).trim().length > maxChars) {
          chunks.push(wordChunk.trim());
          wordChunk = word;
        } else {
          wordChunk = wordChunk ? `${wordChunk} ${word}` : word;
        }
      }
      if (wordChunk) {
        chunks.push(wordChunk.trim());
      }
      continue;
    }

    const candidate = current ? `${current} ${segment}` : segment;
    if (candidate.length > maxChars) {
      chunks.push(current.trim());
      current = segment;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

/**
 * Parses a RIFF/WAVE buffer to locate its fmt chunk and raw PCM data payload.
 */
function parseWavBuffer(buffer) {
  if (
    buffer.length < 44 ||
    buffer.toString('ascii', 0, 4) !== 'RIFF' ||
    buffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    return null;
  }

  let offset = 12;
  let fmtChunk = null;
  let dataPayload = null;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = Math.min(chunkStart + chunkSize, buffer.length);

    if (chunkId === 'fmt ') {
      fmtChunk = buffer.subarray(chunkStart, chunkEnd);
    } else if (chunkId === 'data') {
      dataPayload = buffer.subarray(chunkStart, chunkEnd);
    }

    offset = chunkStart + chunkSize + (chunkSize % 2);
  }

  if (!fmtChunk || !dataPayload) {
    return null;
  }

  return { fmtChunk, dataPayload };
}

/**
 * Concatenates multiple WAV buffers in order into a single valid RIFF/WAVE buffer.
 */
export function concatWavBuffers(wavBuffers) {
  if (wavBuffers.length === 1) {
    return wavBuffers[0];
  }

  const parsedParts = wavBuffers.map(parseWavBuffer);
  if (parsedParts.some((p) => !p)) {
    throw createServiceError('Received invalid WAV audio chunk from Bulbul TTS.', 502);
  }

  const fmtChunk = parsedParts[0].fmtChunk;
  const totalDataSize = parsedParts.reduce((sum, p) => sum + p.dataPayload.length, 0);

  const header = Buffer.alloc(12 + 8 + fmtChunk.length + 8);
  let pos = 0;
  header.write('RIFF', pos, 'ascii');
  pos += 4;
  header.writeUInt32LE(header.length - 8 + totalDataSize, pos);
  pos += 4;
  header.write('WAVE', pos, 'ascii');
  pos += 4;
  header.write('fmt ', pos, 'ascii');
  pos += 4;
  header.writeUInt32LE(fmtChunk.length, pos);
  pos += 4;
  fmtChunk.copy(header, pos);
  pos += fmtChunk.length;
  header.write('data', pos, 'ascii');
  pos += 4;
  header.writeUInt32LE(totalDataSize, pos);

  return Buffer.concat([header, ...parsedParts.map((p) => p.dataPayload)]);
}

async function readErrorMessage(response, fallback) {
  const raw = await response.text().catch(() => '');
  if (!raw) {
    return `${fallback} (HTTP ${response.status})`;
  }
  try {
    const parsed = JSON.parse(raw);
    const detail = parsed?.error?.message || parsed?.detail || parsed?.message || raw;
    return `${fallback} (HTTP ${response.status}): ${detail}`;
  } catch {
    return `${fallback} (HTTP ${response.status}): ${raw.slice(0, 300)}`;
  }
}

async function synthesizeChunk(text, language, apiKey, speaker) {
  const response = await fetch(getTtsUrl(), {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: TTS_MODEL,
      text,
      language_code: language,
      speaker,
      output_audio_codec: 'wav',
      speech_sample_rate: DEFAULT_SAMPLE_RATE,
      pace: 1.0,
      enable_preprocessing: true,
    }),
    signal: AbortSignal.timeout(Math.max(env.sarvam.requestTimeoutMs || 30000, 45000)),
  });

  if (!response.ok) {
    const status = response.status === 401 || response.status === 403 ? 502 : response.status;
    throw createServiceError(
      await readErrorMessage(response, 'Failed to synthesize voice with Sarvam Bulbul TTS'),
      status
    );
  }

  const payload = await response.json();
  const base64Audio = payload?.audios?.[0];
  if (!base64Audio || typeof base64Audio !== 'string') {
    throw createServiceError('Sarvam Bulbul TTS did not return audio data.', 502);
  }

  return Buffer.from(base64Audio, 'base64');
}

/**
 * Generates speech audio in the selected language using Sarvam Bulbul v4-flash.
 * Splits long text into chunks under API limits and concatenates WAV output in order.
 */
export async function synthesizeVoice(text, options = {}) {
  const language = options.language || 'te-IN';
  if (!isSupportedTtsLanguage(language)) {
    throw createServiceError(
      `Unsupported TTS language "${language}". Supported: ${[...SUPPORTED_TTS_LANGUAGES].join(', ')}.`,
      400
    );
  }

  const chunks = splitTextIntoChunks(text, MAX_CHUNK_CHARS);
  if (chunks.length === 0) {
    throw createServiceError('No explanation text was provided for voice generation.', 400);
  }

  const apiKey = getApiKey();
  const speaker = options.speaker || DEFAULT_SPEAKER;

  try {
    const audioBuffers = [];
    for (const chunk of chunks) {
      const buffer = await synthesizeChunk(chunk, language, apiKey, speaker);
      audioBuffers.push(buffer);
    }

    const combinedAudio = concatWavBuffers(audioBuffers);
    logger.info(
      `Bulbul TTS generated audio (language: ${language}, model: ${TTS_MODEL}, chunks: ${chunks.length}, bytes: ${combinedAudio.length})`
    );

    return {
      audioBuffer: combinedAudio,
      contentType: 'audio/wav',
      language,
      model: TTS_MODEL,
      speaker,
      chunksCount: chunks.length,
    };
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw createServiceError('Request to Sarvam Bulbul TTS timed out.', 504);
    }
    throw error;
  }
}
