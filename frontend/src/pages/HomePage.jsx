import { useEffect, useState } from 'react';
import { checkBackendHealth } from '../services/api.js';
import PdfUploadCard from '../components/document/PdfUploadCard.jsx';

const PLANNED_MODULES = [
  {
    title: 'Sarvam Document AI',
    subtitle: 'OCR Extraction',
    description: 'Extract text accurately from scanned government notices, bank letters, and legal PDFs.',
    status: 'Active',
  },
  {
    title: 'Sarvam-105B',
    subtitle: 'Plain-Language Explanation',
    description: 'Translate and simplify complex official language into the user’s preferred Indian language.',
    status: 'Active',
  },
  {
    title: 'Bulbul TTS',
    subtitle: 'Voice Explanation',
    description: 'Generate natural voice narration so citizens can listen to explanations comfortably.',
    status: 'Active',
  },
];

export default function HomePage() {
  const [health, setHealth] = useState({ status: 'checking', message: 'Checking backend...' });

  useEffect(() => {
    let active = true;

    checkBackendHealth()
      .then((data) => {
        if (!active) return;
        setHealth({
          status: 'connected',
          message: `API online • SQLite: ${data.database}`,
        });
      })
      .catch(() => {
        if (!active) return;
        setHealth({
          status: 'offline',
          message: 'Backend offline (start backend server on port 5000)',
        });
      });

    return () => {
      active = false;
    };
  }, []);

  const badgeStyles = {
    checking: 'bg-amber-50 text-amber-700 border-amber-200',
    connected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    offline: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            Project Scaffold Ready
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${badgeStyles[health.status]}`}
          >
            {health.message}
          </span>
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          BharatDoc AI
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          Understand government notices, bank documents, and legal documents in your preferred
          Indian language. The full-stack workspace is initialized and ready for AI integration.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {PLANNED_MODULES.map((mod) => (
            <div
              key={mod.title}
              className="rounded-xl border border-slate-200 bg-slate-50 p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                {mod.subtitle}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">{mod.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{mod.description}</p>
              <span
                className={`mt-4 inline-block rounded px-2 py-0.5 text-xs ${
                  mod.status === 'Active'
                    ? 'bg-emerald-100 font-medium text-emerald-700'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {mod.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <PdfUploadCard />
    </div>
  );
}
