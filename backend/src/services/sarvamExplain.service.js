import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const SUPPORTED_EXPLANATION_LANGUAGES = {
  'te-IN': { name: 'Telugu', nativeName: 'తెలుగు' },
  'hi-IN': { name: 'Hindi', nativeName: 'हिन्दी' },
  'ta-IN': { name: 'Tamil', nativeName: 'தமிழ்' },
  'kn-IN': { name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  'ml-IN': { name: 'Malayalam', nativeName: 'മലയാളം' },
};

const DEFAULT_DISCLAIMERS = {
  Telugu:
    'ఈ వివరణ కేవలం సమాచారం కోసం మాత్రమే. ఇది న్యాయపరమైన లేదా ఆర్థిక సలహా కాదు. నిర్ణయాలు తీసుకునే ముందు అసలు పత్రాన్ని లేదా సంబంధిత అధికారిని సంప్రదించండి.',
  Hindi:
    'यह व्याख्या केवल जानकारी के उद्देश्य से है। यह कानूनी या वित्तीय सलाह नहीं है। कोई भी निर्णय लेने से पहले मूल दस्तावेज़ या संबंधित अधिकारी से पुष्टि करें।',
  Tamil:
    'இந்த விளக்கம் தகவல் நோக்கத்திற்காக மட்டுமே. இது சட்ட அல்லது நிதி ஆலோசனை அல்ல. எந்த முடிவையும் எடுப்பதற்கு முன் அசல் ஆவணத்தை அல்லது தொடர்புடைய அதிகாரியை அணுகவும்.',
  Kannada:
    'ಈ ವಿವರಣೆಯು ಕೇವಲ ಮಾಹಿತಿ ಉದ್ದೇಶಕ್ಕಾಗಿ ಮಾತ್ರ. ಇದು ಕಾನೂನು ಅಥವಾ ಆರ್ಥಿಕ ಸಲಹೆಯಲ್ಲ. ಯಾವುದೇ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಳ್ಳುವ ಮೊದಲು ಮೂಲ ದಾಖಲೆ ಅಥವಾ ಸಂಬಂಧಿತ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
  Malayalam:
    'ഈ വിശദീകരണം വിവരങ്ങൾക്ക് വേണ്ടിയുള്ളതാണ് മാത്രം. ഇത് നിയമപരമായോ സാമ്പത്തികമായോ ഉള്ള ഉപദേശമല്ല. ഏതെങ്കിലും തീരുമാനം എടുക്കുന്നതിന് മുമ്പ് യഥാർത്ഥ രേഖയോ ബന്ധപ്പെട്ട ഉദ്യോഗസ്ഥനെയോ സമീപിക്കുക.',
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

function getChatCompletionsUrl() {
  return `${env.sarvam.baseUrl}/v2/chat/completions`;
}

export function getSupportedLanguageInfo(languageCode) {
  return SUPPORTED_EXPLANATION_LANGUAGES[languageCode] || null;
}

function buildSystemPrompt(languageInfo, category) {
  const legalNote =
    category === 'legal'
      ? 'This document may be legal in nature. Include a clear informational-only, not-legal-advice disclaimer.'
      : 'Include a clear informational-only disclaimer (and state it is not legal or financial advice if applicable).';

  return `You are BharatDoc AI, an assistant that helps Indian citizens understand government notices, bank documents, and legal documents clearly and accurately.

OUTPUT LANGUAGE:
- Write ALL explanations in ${languageInfo.name} (${languageInfo.nativeName}) using natural, simple, everyday ${languageInfo.name} script.
- Keep exact proper nouns, reference numbers, dates, amounts, percentages, URLs, and specific conditions verbatim as they appear in the document.

ACCURACY & SAFETY RULES:
1. Never invent, guess, or assume any missing information. If something is absent, do not fabricate it.
2. Preserve all names, dates, deadlines, monetary amounts, and conditions exactly.
3. Clearly mention any unclear, ambiguous, or unreadable information in "unclearInformation".
4. Clearly distinguish facts explicitly stated in the document from any helpful plain-language interpretation.
5. Do NOT claim that an action is legally required unless the document explicitly supports it.
6. ${legalNote}

RESPONSE FORMAT:
Respond with ONLY a valid JSON object matching this exact schema (no markdown fences, no extra text before or after):
{
  "simpleSummary": "A clear, simple summary in ${languageInfo.name}.",
  "importantPoints": ["Bullet point 1", "Bullet point 2"],
  "importantDatesAndDeadlines": ["Exact date/deadline and what it refers to"],
  "importantAmounts": ["Exact amount and what it refers to"],
  "requiredActions": ["Action clearly supported by the document"],
  "warnings": ["Late fees, penalties, or risks stated in the document"],
  "unclearInformation": ["Any unclear or unreadable parts, or empty array if all clear"],
  "disclaimer": "Clear informational-only disclaimer in ${languageInfo.name}."
}

For any list field with no matching details in the document, return an empty array [].`;
}

function toStringArray(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim()))
      .filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }
  return [];
}

function parseExplanationJson(rawContent, languageInfo, finishReason = null) {
  const cleaned = String(rawContent || '').trim();
  if (!cleaned) {
    throw createServiceError('Sarvam-105B returned an empty explanation response.', 502);
  }

  let candidate = cleaned;
  // Strip markdown code fences if the model wrapped the JSON
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    candidate = fenceMatch[1].trim();
  }

  let parsed = null;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        parsed = JSON.parse(candidate.slice(start, end + 1));
      } catch {
        parsed = null;
      }
    }
  }

  const defaultDisclaimer =
    DEFAULT_DISCLAIMERS[languageInfo.name] || DEFAULT_DISCLAIMERS.Hindi;

  if (!parsed || typeof parsed !== 'object') {
    const msg =
      finishReason === 'length'
        ? 'Sarvam-105B output was truncated before finishing JSON. Please try again with a shorter document.'
        : 'Sarvam-105B returned an invalid JSON format. Please try again.';
    throw createServiceError(msg, 502);
  }

  return {
    simpleSummary:
      typeof parsed.simpleSummary === 'string' && parsed.simpleSummary.trim()
        ? parsed.simpleSummary.trim()
        : '',
    importantPoints: toStringArray(parsed.importantPoints),
    importantDatesAndDeadlines: toStringArray(parsed.importantDatesAndDeadlines),
    importantAmounts: toStringArray(parsed.importantAmounts),
    requiredActions: toStringArray(parsed.requiredActions),
    warnings: toStringArray(parsed.warnings),
    unclearInformation: toStringArray(parsed.unclearInformation),
    disclaimer:
      typeof parsed.disclaimer === 'string' && parsed.disclaimer.trim()
        ? parsed.disclaimer.trim()
        : defaultDisclaimer,
  };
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

/**
 * Generates a structured plain-language explanation of OCR text
 * using Sarvam-105B via POST /v2/chat/completions.
 */
export async function explainDocument(extractedText, options = {}) {
  const language = options.language || 'te-IN';
  const languageInfo = getSupportedLanguageInfo(language);
  if (!languageInfo) {
    throw createServiceError(
      `Unsupported language "${language}". Supported languages: ${Object.keys(SUPPORTED_EXPLANATION_LANGUAGES).join(', ')}.`,
      400
    );
  }

  const trimmedText = typeof extractedText === 'string' ? extractedText.trim() : '';
  if (!trimmedText) {
    throw createServiceError('No extracted text was provided for explanation.', 400);
  }

  const apiKey = getApiKey();
  const model = env.sarvam.llmModel || 'sarvam-105b';
  const timeoutMs = Math.max(env.sarvam.requestTimeoutMs || 30000, 60000);

  const requestBody = {
    model,
    messages: [
      {
        role: 'system',
        content: buildSystemPrompt(languageInfo, options.category || 'general'),
      },
      {
        role: 'user',
        content: `Please explain the following document text strictly according to the rules and JSON format.\n\nDOCUMENT TEXT:\n${trimmedText}`,
      },
    ],
    reasoning_effort: 'none',
    temperature: 0.2,
    max_tokens: 4096,
    stream: false,
  };

  try {
    const response = await fetch(getChatCompletionsUrl(), {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      const status = response.status === 401 || response.status === 403 ? 502 : response.status;
      throw createServiceError(
        await readErrorMessage(response, 'Failed to generate explanation with Sarvam-105B'),
        status
      );
    }

    const payload = await response.json();
    const choice = payload?.choices?.[0];
    const rawContent = choice?.message?.content;
    if (!rawContent || !String(rawContent).trim()) {
      const reason = choice?.finish_reason === 'length'
        ? 'Sarvam-105B reached its token limit while reasoning. Please try a shorter document or try again.'
        : 'Sarvam-105B returned an empty explanation response.';
      throw createServiceError(reason, 502);
    }
    const explanation = parseExplanationJson(rawContent, languageInfo, choice?.finish_reason);

    logger.info(
      `Sarvam-105B explanation generated (language: ${language}, model: ${payload?.model || model})`
    );

    return {
      language,
      languageName: languageInfo.name,
      model: payload?.model || model,
      explanation,
      usage: payload?.usage || null,
    };
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw createServiceError('Request to Sarvam-105B timed out.', 504);
    }
    throw error;
  }
}
