import { useRef, useState } from 'react';
import { uploadPdfAndExtractText } from '../../services/api.js';
import ExplanationSection from './ExplanationSection.jsx';

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PdfUploadCard() {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  function validateAndSelectFile(file) {
    setError('');
    setResult(null);
    setCopied(false);

    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setSelectedFile(null);
      setError('Invalid file type. Please select a PDF (.pdf) document.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null);
      setError('File exceeds the 20 MB limit. Please upload a smaller PDF.');
      return;
    }

    setSelectedFile(file);
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    validateAndSelectFile(file);
  }

  function handleDragOver(event) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    validateAndSelectFile(file);
  }

  function handleClear() {
    setSelectedFile(null);
    setError('');
    setResult(null);
    setCopied(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedFile || isLoading) return;

    setIsLoading(true);
    setError('');
    setResult(null);
    setCopied(false);

    try {
      const response = await uploadPdfAndExtractText(selectedFile, 'en-IN');
      setResult(response.data);
    } catch (err) {
      setError(err.message || 'Failed to upload and extract text from the PDF.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopyText() {
    if (!result?.extractedText) return;
    try {
      await navigator.clipboard.writeText(result.extractedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy text to clipboard.');
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Upload PDF Document
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Extract text using Sarvam Document AI (currently configured for English{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">en-IN</code>).
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          PDF only &middot; Max 20 MB
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-slate-100/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.75}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
              />
            </svg>
          </div>
          <p className="mt-3 text-sm font-medium text-slate-800">
            Drag and drop your PDF here, or{' '}
            <span className="text-indigo-600 underline">browse files</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Accepted format: .pdf up to 20 MB
          </p>
        </div>

        {selectedFile && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">
                {formatFileSize(selectedFile.size)} &middot; application/pdf
              </p>
            </div>
            <button
              type="button"
              onClick={handleClear}
              disabled={isLoading}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!selectedFile || isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {isLoading && (
              <svg
                className="h-4 w-4 animate-spin text-white"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                />
              </svg>
            )}
            {isLoading ? 'Processing OCR...' : 'Upload and Extract Text'}
          </button>

          {isLoading && (
            <span className="text-xs text-slate-500">
              Submitting document and polling Sarvam Document AI for results...
            </span>
          )}
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <p className="font-medium">Unable to extract text</p>
          <p className="mt-0.5">{error}</p>
        </div>
      )}

      {result && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Extracted Text
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                File: {result.fileName} &middot; Language: {result.language} &middot; Job:{' '}
                <code className="rounded bg-white px-1 py-0.5 text-xs">{result.jobId}</code>
                {result.usage?.pages_total != null && (
                  <> &middot; Pages: {result.usage.pages_total}</>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyText}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {copied ? 'Copied!' : 'Copy Text'}
            </button>
          </div>

          <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-4 font-sans text-sm leading-relaxed text-slate-800">
            {result.extractedText || 'No readable text was returned for this document.'}
          </pre>

          <ExplanationSection
            documentId={result.documentId}
            extractedText={result.extractedText}
          />
        </div>
      )}
    </section>
  );
}
