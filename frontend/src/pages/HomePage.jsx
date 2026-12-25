import { useEffect, useState } from 'react';
import { checkBackendHealth } from '../services/api.js';
import PdfUploadCard from '../components/document/PdfUploadCard.jsx';

const HOW_TO_USE_STEPS = [
  {
    step: '01',
    title: 'Upload your document',
    description:
      'Drop any government notice, bank letter, or legal PDF (up to 20 MB). We securely read every page in seconds.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
      />
    ),
    accent: 'bg-blue-50 text-blue-600 ring-blue-100',
  },
  {
    step: '02',
    title: 'Read in plain language',
    description:
      'Get a clear summary highlighting key dates, amounts, required actions, and warnings—without confusing jargon.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    ),
    accent: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
  },
  {
    step: '03',
    title: 'Listen in your language',
    description:
      'Tap Listen to hear the entire explanation spoken clearly in Telugu, Hindi, Tamil, Kannada, or Malayalam.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
      />
    ),
    accent: 'bg-violet-50 text-violet-600 ring-violet-100',
  },
];

const SUPPORTED_LANGUAGE_CHIPS = [
  { native: 'తెలుగు', english: 'Telugu' },
  { native: 'हिन्दी', english: 'Hindi' },
  { native: 'தமிழ்', english: 'Tamil' },
  { native: 'ಕನ್ನಡ', english: 'Kannada' },
  { native: 'മലയാളം', english: 'Malayalam' },
];

export default function HomePage() {
  const [health, setHealth] = useState({ status: 'checking', message: 'Connecting...' });

  useEffect(() => {
    let active = true;

    checkBackendHealth()
      .then(() => {
        if (!active) return;
        setHealth({
          status: 'connected',
          message: 'Ready to process documents',
        });
      })
      .catch(() => {
        if (!active) return;
        setHealth({
          status: 'offline',
          message: 'Service temporarily unavailable',
        });
      });

    return () => {
      active = false;
    };
  }, []);

  const dotColor = {
    checking: 'bg-amber-400',
    connected: 'bg-emerald-500',
    offline: 'bg-rose-500',
  };

  return (
    <div id="top">
      {/* Hero Section */}
      <section className="hero-glow border-b border-slate-200/70">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8 lg:pb-20 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm">
              <span className={`h-2 w-2 rounded-full ${dotColor[health.status]}`} />
              <span>{health.message}</span>
            </div>

            <h1 className="animate-fade-in-up mt-6 text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Understand Every Document{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                in Your Language.
              </span>
            </h1>

            <p className="animate-fade-in-up mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Turn complex government notices, bank letters, and legal PDFs into clear,
              easy-to-read summaries and natural voice explanations—so you never miss an
              important date, amount, or action.
            </p>

            <div className="animate-fade-in-up mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="#upload-section"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition duration-200 hover:-translate-y-0.5 hover:from-blue-700 hover:to-violet-700 hover:shadow-xl hover:shadow-blue-600/30 sm:w-auto"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.2}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                  />
                </svg>
                Upload Your PDF
              </a>
              <a
                href="#how-to-use"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
              >
                How to Use
              </a>
            </div>

            <div
              id="languages"
              className="mt-8 flex flex-wrap items-center justify-center gap-2"
            >
              <span className="mr-1 text-xs font-medium text-slate-400">
                Available in:
              </span>
              {SUPPORTED_LANGUAGE_CHIPS.map((lang) => (
                <span
                  key={lang.english}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-xs"
                >
                  <span>{lang.native}</span>
                  <span className="text-slate-400">&middot; {lang.english}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Upload & Document Workspace */}
      <div
        id="upload-section"
        className="mx-auto max-w-5xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
      >
        <PdfUploadCard />
      </div>

      {/* How to Use Section */}
      <section
        id="how-to-use"
        className="border-t border-slate-200/70 bg-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              How to Use
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              From confusing paperwork to clarity in 3 simple steps
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_TO_USE_STEPS.map((item) => (
              <div
                key={item.step}
                className="group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:shadow-lg hover:shadow-slate-200/60"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${item.accent}`}
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.8}
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </svg>
                  </div>
                  <span className="text-xs font-bold tracking-widest text-slate-300">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
