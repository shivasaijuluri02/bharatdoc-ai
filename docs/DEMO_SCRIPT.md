# BharatDoc AI — Hackathon Demo Script (2–3 Minutes)

**Goal:** Show a complete, end-to-end journey from an official English PDF notice → accurate OCR → plain-language multilingual explanation → natural Indian-language voice narration using Sarvam AI.

**Pre-Demo Checklist:**
- Backend running (`cd backend && npm run dev`) on `http://localhost:5000`
- Frontend running (`cd frontend && npm run dev`) on `http://localhost:5173`
- Green badge visible: `API online • SQLite: connected`
- Sample PDF ready (e.g., a 1-page government tax notice with reference number, deadline, and late fee)
- Audio output enabled on your laptop / speakers

---

## 0:00 – 0:25 | Hook & Problem
> "Every day, millions of Indian citizens receive government notices, bank letters, and legal documents written in dense official English. Missing a single deadline or fee can cost money or cause unnecessary stress. That's why we built **BharatDoc AI**—powered by **Sarvam AI**."

*(Show the BharatDoc AI home screen highlighting all three active Sarvam modules and the connected backend/SQLite badge.)*

---

## 0:25 – 0:55 | Step 1: PDF Upload & Sarvam Document AI OCR
**Action:**
1. Drag and drop the sample English PDF notice onto the upload area.
2. Point out the filename, file size, and `PDF only · Max 20 MB` validation.
3. Click **Upload and Extract Text**.

**Talking Point:**
> "Behind the scenes, our Express backend validates the PDF—including its `%PDF-` magic header—and runs **Sarvam Document AI's** asynchronous workflow: submit, poll status, and retrieve ordered text blocks. All API keys stay strictly on the server, and temporary uploaded files are deleted automatically right after processing."

*(Point to the extracted text, page count, and Sarvam Job ID.)*

---

## 0:55 – 1:45 | Step 2: Plain-Language Explanation with Sarvam-105B
**Action:**
1. Select **Telugu (తెలుగు)** in the language dropdown.
2. Click **Explain Document** (~1–3 seconds).
3. Scroll briefly through the organized sections: **Simple Summary**, **Important Points**, **Important Dates & Deadlines**, **Important Amounts**, **Required Actions**, **Warnings**, and **Disclaimer**.
4. *(Optional bonus)* Switch to **Hindi (हिन्दी)** and click **Explain Document** to show instant multi-language support.

**Talking Point:**
> "Instead of dumping raw text, **Sarvam-105B** explains the notice in clear, everyday Telugu—while preserving exact reference numbers, dates, and rupee amounts. It never invents missing details, clearly separates facts from guidance, and includes an informational-not-legal-advice disclaimer. We support Telugu, Hindi, Tamil, Kannada, and Malayalam."

---

## 1:45 – 2:30 | Step 3: Voice Narration with Bulbul `v4-flash`
**Action:**
1. Click **Listen** (only generates audio on demand).
2. Let a few seconds of the natural Telugu (or Hindi) voice play aloud.
3. Click **Pause**, then **Resume** (or scrub the audio player bar).

**Talking Point:**
> "For citizens who prefer listening over reading, clicking **Listen** sends the existing explanation—without regenerating anything via the LLM—to **Sarvam Bulbul `v4-flash`**. Long explanations are automatically split within API limits and stitched cleanly into one seamless WAV file with pause and resume controls."

---

## 2:30 – 2:50 | Wrap-Up & Impact
> "BharatDoc AI combines three Sarvam AI capabilities—Document AI, Sarvam-105B, and Bulbul `v4-flash`—into one fast, accessible, privacy-friendly tool built for Bharat. Next, we plan to add image uploads, regional-language OCR input, document history, and grounded follow-up Q&A. Thank you!"

---

## Quick Backup Tips
- If live Wi-Fi is slow during judging, mention that Sarvam Document AI uses async job polling and keep a pre-extracted screenshot in `docs/screenshots/` as backup.
- Show one invalid upload (optional) if judges ask about security/validation—non-PDFs are rejected with HTTP `400`.
