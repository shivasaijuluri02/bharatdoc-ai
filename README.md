# BharatDoc AI

**Understand official documents in your preferred Indian language — read, simplified, and spoken aloud with Sarvam AI.**

BharatDoc AI is a hackathon project that helps Indian citizens understand complex government notices, bank documents, and legal documents by combining **Sarvam Document AI (OCR)**, **Sarvam-105B (plain-language explanation)**, and **Bulbul `v4-flash` (Text-to-Speech)** inside a clean, privacy-conscious full-stack web app.

---

## Problem Statement

Millions of Indian citizens receive critical government notices, bank letters, and legal documents written in dense, formal English or bureaucratic jargon. Misunderstanding a single deadline, fee, or required action can cause financial penalties, missed benefits, or legal trouble—especially for people who prefer regional Indian languages or who benefit from audio explanations.

## Solution

BharatDoc AI turns any PDF notice into clear, structured, spoken guidance in seconds:

1. **Upload & OCR:** Extracts accurate text and reading order from PDF documents using **Sarvam Document AI**.
2. **Simplify & Translate:** Converts dense official wording into a structured, fact-grounded explanation in **Telugu, Hindi, Tamil, Kannada, or Malayalam** using **Sarvam-105B**—preserving exact names, dates, amounts, reference numbers, and conditions.
3. **Listen Aloud:** Generates natural voice narration of the explanation on demand using **Bulbul `v4-flash`** so citizens can listen, pause, and resume comfortably.

---

## Features

- **Secure PDF Upload:** Drag-and-drop or browse (PDF-only, `20 MB` limit, MIME + extension + `%PDF-` magic-header validation, automatic temporary file cleanup).
- **Async OCR Pipeline:** Full Sarvam Document AI workflow (submit → poll status → retrieve ordered text blocks).
- **Structured Multilingual Explanations:**
  - Simple Summary
  - Important Points
  - Important Dates & Deadlines
  - Important Amounts
  - Required Actions
  - Warnings
  - Unclear / Unreadable Information (when applicable)
  - Informational / Not-Legal-Advice Disclaimer
- **5 Indian Languages:** Telugu (`te-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), Kannada (`kn-IN`), and Malayalam (`ml-IN`).
- **On-Demand Voice Narration:** Generated only when clicking **Listen**; long explanations are chunked within API limits and concatenated cleanly into valid `RIFF/WAVE` audio with Play / Pause / Resume controls.
- **Zero Frontend Key Exposure:** All Sarvam AI requests execute exclusively on the Express backend.
- **Local SQLite Persistence:** Stores document metadata, extracted OCR text, preferred language, and generated explanations cleanly without external database setup.

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4 |
| **Backend** | Node.js (v22+), Express 4, Multer |
| **Database** | SQLite (`better-sqlite3`, WAL mode) |
| **OCR** | Sarvam Document AI (`POST /doc-ai/v1/job/parse`) |
| **Explanation LLM** | Sarvam-105B (`POST /v2/chat/completions`, `reasoning_effort: "none"`) |
| **Text-to-Speech** | Sarvam Bulbul `v4-flash` (`POST /text-to-speech`) |

---

## Architecture

```mermaid
flowchart LR
    U[Citizen Browser] --> FE["React + Vite Frontend\n(localhost:5173)"]
    FE -- "POST /api/documents/upload\n(PDF FormData)" --> BE["Express API Server\n(localhost:5000)"]
    FE -- "POST /api/documents/:id/explain\n(language)" --> BE
    FE -- "POST /api/documents/:id/tts\n(existing explanation)" --> BE

    BE -- "Save metadata, OCR,\nand explanation" --> DB[("SQLite\nbharatdoc.db")]
    BE -- "Temp PDF\n(deleted in finally)" --> UP["backend/uploads/"]

    BE -- "1. Parse → Poll → Results" --> OCR["Sarvam Document AI\n(/doc-ai/v1/job/parse)"]
    BE -- "2. Structured JSON\n(5 Indian Languages)" --> LLM["Sarvam-105B\n(/v2/chat/completions)"]
    BE -- "3. Chunked WAV\n(Merged in order)" --> TTS["Bulbul v4-flash\n(/text-to-speech)"]
```

### Project Structure

```text
BharatDoc-AI/
├── frontend/                   # React 19 + Vite 6 + Tailwind CSS v4 client
│   └── src/
│       ├── components/
│       │   ├── document/       # PdfUploadCard.jsx, ExplanationSection.jsx
│       │   └── layout/         # Navbar.jsx
│       ├── pages/              # HomePage.jsx, NotFoundPage.jsx
│       ├── services/           # api.js (backend client only — no API keys)
│       └── utils/              # constants.js
├── backend/                    # Node.js + Express 4 + SQLite API server
│   ├── data/                   # SQLite DB (gitignored)
│   ├── uploads/                # Temporary uploaded PDFs (gitignored)
│   └── src/
│       ├── config/             # env.js
│       ├── controllers/        # health.controller.js, document.controller.js
│       ├── database/           # db.js, schema.sql
│       ├── middleware/         # upload.js, errorHandler.js, notFound.js
│       ├── routes/             # index.js, health.routes.js, document.routes.js
│       ├── services/           # sarvamOcr, sarvamExplain, bulbulTts
│       └── utils/              # logger.js
├── docs/
│   ├── DEMO_SCRIPT.md          # 2–3 minute hackathon demo script
│   ├── TESTING.md              # Verified test results & known limitations
│   └── screenshots/            # UI screenshots (add before submission)
├── .gitignore
└── README.md
```

---

## Installation & Setup

### Prerequisites

- **Node.js** >= 20 (tested with `v22.18.0`)
- **npm** >= 10
- A valid **Sarvam AI API Key**

### 1. Backend Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit backend/.env and set your real SARVAM_API_KEY
npm run dev
```

Runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 2. Frontend Setup

Open a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Runs at `http://localhost:5173` (Vite proxies `/api` requests to `http://localhost:5000`).

---

## Environment Variables (Placeholders Only)

**`backend/.env`** (copy from `backend/.env.example`):

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
DATABASE_PATH=./data/bharatdoc.db
UPLOAD_DIR=./uploads
MAX_UPLOAD_SIZE_MB=20

# Server-side only — NEVER expose to the frontend
SARVAM_API_KEY=your_sarvam_api_key_here
SARVAM_API_BASE_URL=https://api.sarvam.ai
SARVAM_OCR_ENDPOINT=/doc-ai/v1/job/parse
SARVAM_OCR_POLL_INTERVAL_MS=2000
SARVAM_OCR_POLL_TIMEOUT_MS=120000
SARVAM_LLM_MODEL=sarvam-105b
SARVAM_TTS_MODEL=bulbul:v4-flash
```

**`frontend/.env`** (copy from `frontend/.env.example`):

```env
# Public configuration ONLY — NEVER place API keys here
VITE_API_BASE_URL=/api
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Returns server status and SQLite connectivity. |
| `POST` | `/api/documents/upload` | Accepts `multipart/form-data` PDF (`file`, optional `language`, default `en-IN`), runs Sarvam Document AI async OCR, saves text to SQLite, deletes temp file, and returns `{ documentId, jobId, fileName, fileSize, language, status, usage, extractedText }`. |
| `POST` | `/api/documents/:id/explain` | Accepts `{ language, extractedText? }`, reuses OCR text from SQLite if omitted, calls Sarvam-105B, saves structured JSON explanation, and returns `{ documentId, language, languageName, model, explanation, usage }`. |
| `POST` | `/api/documents/:id/tts` | Accepts `{ language?, explanation? }`, reuses the existing explanation without calling the LLM again, synthesizes chunked `bulbul:v4-flash` WAV audio, and returns `audio/wav` with `X-TTS-Language`, `X-TTS-Model`, and `X-TTS-Chunks` headers. |

---

## Supported Document Types & Languages

- **Upload format (MVP):** PDF documents (`.pdf`), up to `20 MB`
- **Document categories:** Government notices, bank documents, legal documents
- **OCR input language (MVP):** English (`en-IN`)
- **Explanation & voice languages:**
  - Telugu (`te-IN` — తెలుగు)
  - Hindi (`hi-IN` — हिन्दी)
  - Tamil (`ta-IN` — தமிழ்)
  - Kannada (`kn-IN` — ಕನ್ನಡ)
  - Malayalam (`ml-IN` — മലയാളം)

---

## Documentation

- [Demo Script (2–3 min)](docs/DEMO_SCRIPT.md)
- [Testing Report & Known Limitations](docs/TESTING.md)
- Screenshots folder: `docs/screenshots/` (add captured UI screenshots before final submission)

---

## Future Enhancements

- Support image uploads (JPG/PNG) and multi-language OCR input (regional-language PDFs)
- Expand explanations and voice narration to additional Indian languages (Marathi, Bengali, Gujarati, Punjabi, Odia, etc.)
- Document history page displaying past uploads saved in SQLite
- Follow-up Q&A chat grounded strictly in the uploaded document text
- Speaker voice selection and downloadable audio/summary export
- Side-by-side original document preview with highlighted deadlines and amounts
