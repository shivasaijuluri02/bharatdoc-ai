# BharatDoc AI — Testing Report & Known Limitations

All core MVP features were tested live against the real Sarvam AI APIs using local SQLite persistence and a production Vite build.

---

## 1. Backend Health & Database

| Test | Endpoint | Result | Notes |
|------|----------|--------|-------|
| Server startup & SQLite init | `GET /api/health` | **PASS** | Returns `HTTP 200`, `"status": "ok"`, `"database": "connected"` (`better-sqlite3`, WAL mode). |
| Unknown route handling | `GET /api/unknown` | **PASS** | Returns structured `HTTP 404` JSON. |

---

## 2. PDF Upload & Sarvam Document AI OCR

| Test | Result | Details |
|------|--------|---------|
| Missing file upload | **PASS** | Rejected with `HTTP 400`. |
| Non-PDF file (`.txt` / `README.md`) | **PASS** | Rejected with `HTTP 400` (`Only PDF files (.pdf) are allowed.`). |
| Spoofed `.pdf` (invalid magic header) | **PASS** | Rejected with `HTTP 400` (`%PDF-` check). |
| Valid English PDF (`sample-notice.pdf`) | **PASS** | Submitted to `POST /doc-ai/v1/job/parse` (`language: en-IN`), polled to `completed`, extracted ordered text from `page.blocks` / `page.page_num`, saved to SQLite. |
| Temporary file cleanup | **PASS** | `backend/uploads/` contains only `.gitkeep` after processing. |

---

## 3. Multilingual Explanations (Sarvam-105B)

Tested via `POST https://api.sarvam.ai/v2/chat/completions` (`model: "sarvam-105b"`, `reasoning_effort: "none"`, `api-subscription-key` header).

| Language | Code | Status | Time | Notes |
|----------|------|--------|------|-------|
| Telugu | `te-IN` | **PASS** | `1.4s` | Exact dates, amounts, reference numbers, and disclaimer preserved in Telugu script. |
| Hindi | `hi-IN` | **PASS** | `1.4s` | All structured sections populated accurately in Hindi script. |
| Tamil | `ta-IN` | **PASS** | `1.0s` | Valid structured JSON in Tamil script. |
| Kannada | `kn-IN` | **PASS** | `1.1s` | Valid structured JSON in Kannada script. |
| Malayalam | `ml-IN` | **PASS** | `1.7s` | Valid structured JSON in Malayalam script. |
| Multi-page PDF (`docId: 6`, 6,476 chars) | `te-IN`, `hi-IN` | **PASS** | `3.3s` / `2.6s` | Confirmed no token truncation after setting `reasoning_effort: "none"`. |
| Unsupported language (`xx-XX`) | — | **PASS** | — | Rejected with `HTTP 400`. |

---

## 4. Voice Explanations (Bulbul `v4-flash` TTS)

Tested via `POST https://api.sarvam.ai/text-to-speech` (`model: "bulbul:v4-flash"`, `speaker: "shubh_enhi_ads"`, `output_audio_codec: "wav"`, `speech_sample_rate: 22050`).

| Test | Code | Status | Time | Output |
|------|------|--------|------|--------|
| Telugu audio | `te-IN` | **PASS** | `1.9s` | `458,684` B valid `RIFF/WAVE`, `X-TTS-Language: te-IN` |
| Hindi audio | `hi-IN` | **PASS** | `1.3s` | `458,684` B valid `RIFF/WAVE`, `X-TTS-Language: hi-IN` |
| Tamil audio | `ta-IN` | **PASS** | `1.2s` | `497,492` B valid `RIFF/WAVE`, `X-TTS-Language: ta-IN` |
| Kannada audio | `kn-IN` | **PASS** | `1.5s` | `455,156` B valid `RIFF/WAVE`, `X-TTS-Language: kn-IN` |
| Malayalam audio | `ml-IN` | **PASS** | `0.9s` | `504,548` B valid `RIFF/WAVE`, `X-TTS-Language: ml-IN` |
| Long text chunking | — | **PASS** | — | `3,500`-char sample split cleanly into `2` chunks (`max 1,987` chars ≤ `2,000`). |
| Multi-chunk WAV merge | — | **PASS** | — | Concatenated two WAV chunks into a single valid `RIFF/WAVE` (`917,324` B). |
| Unsupported language (`xx-XX`) | — | **PASS** | — | Rejected with `HTTP 400`. |

---

## 5. Build & Security Checks

| Check | Status | Details |
|-------|--------|---------|
| Frontend production build | **PASS** | `npm run build` completed in `1.01s` with zero errors. |
| Frontend secret exposure scan | **PASS** | `0` occurrences of `SARVAM_API_KEY`, `api-subscription-key`, or `Bearer ` in `frontend/src` or `frontend/dist`. |
| `.gitignore` protection | **PASS** | Excludes `.env` files, SQLite DB files (`backend/data/*`), uploaded PDFs (`backend/uploads/*`), `node_modules/`, and `dist/`. |

---

## Known Limitations

- **PDF only in MVP:** Image formats (JPG/PNG) and camera scans are not yet enabled.
- **OCR input language:** Currently defaults to English (`en-IN`) documents.
- **Explanation & TTS language set:** Currently supports 5 Indian languages (`te-IN`, `hi-IN`, `ta-IN`, `kn-IN`, `ml-IN`).
- **Single voice persona:** Uses the default `bulbul:v4-flash` speaker (`shubh_enhi_ads`); user-selectable voice personas are planned for a future update.
- **No automated browser E2E run:** UI verification was done via production build checks and API tests because Chrome remote debugging was disabled locally.
- **No authentication / multi-user isolation:** Designed for local hackathon demonstration; add auth before public deployment.
