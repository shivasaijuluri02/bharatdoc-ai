import { useEffect, useRef, useState } from 'react';
import { explainDocument, generateExplanationAudio } from '../../services/api.js';

const EXPLANATION_LANGUAGES = [
  { code: 'te-IN', label: 'Telugu (తెలుగు)' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)' },
];

function ListSection({ title, items, emptyText, accent = 'slate' }) {
  const accentStyles = {
    slate: 'border-slate-200 bg-white',
    indigo: 'border-indigo-200 bg-indigo-50/40',
    amber: 'border-amber-200 bg-amber-50/50',
    emerald: 'border-emerald-200 bg-emerald-50/40',
    rose: 'border-rose-200 bg-rose-50/40',
  };

  return (
    <div className={`rounded-xl border p-4 ${accentStyles[accent] || accentStyles.slate}`}>
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      {items && items.length > 0 ? (
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
          {items.map((item, idx) => (
            <li key={`${title}-${idx}`}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1.5 text-sm text-slate-500">{emptyText}</p>
      )}
    </div>
  );
}

export default function ExplanationSection({ documentId, extractedText }) {
  const audioRef = useRef(null);
  const [language, setLanguage] = useState('te-IN');
  const [isExplaining, setIsExplaining] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [audioState, setAudioState] = useState(null); // { url, language, chunks, model }
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (audioState?.url) {
        URL.revokeObjectURL(audioState.url);
      }
    };
  }, [audioState?.url]);

  function clearAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioError('');
    setAudioState((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  }

  async function handleExplain() {
    if (!documentId || !extractedText || isExplaining) return;

    setIsExplaining(true);
    setError('');
    clearAudio();

    try {
      const response = await explainDocument(documentId, {
        language,
        extractedText,
      });
      setData(response.data);
    } catch (err) {
      setError(err.message || 'Failed to generate document explanation.');
    } finally {
      setIsExplaining(false);
    }
  }

  async function handleListen() {
    if (!data?.explanation || isGeneratingAudio) return;

    // If audio is already generated for this exact explanation language, toggle play/pause
    if (audioState && audioState.language === data.language && audioRef.current) {
      if (audioRef.current.paused) {
        try {
          await audioRef.current.play();
        } catch {
          setAudioError('Could not start audio playback.');
        }
      } else {
        audioRef.current.pause();
      }
      return;
    }

    setIsGeneratingAudio(true);
    setAudioError('');

    try {
      const result = await generateExplanationAudio(data.documentId || documentId, {
        language: data.language,
        explanation: data.explanation,
      });
      const url = URL.createObjectURL(result.blob);
      setAudioState((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return {
          url,
          language: result.language,
          chunks: result.chunks,
          model: result.model,
        };
      });
    } catch (err) {
      setAudioError(err.message || 'Failed to generate voice explanation.');
    } finally {
      setIsGeneratingAudio(false);
    }
  }

  const exp = data?.explanation;

  return (
    <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50/30 p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Explain Document with Sarvam-105B
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Choose your preferred Indian language to get a simple, structured explanation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span>Language:</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={isExplaining}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-60"
            >
              {EXPLANATION_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleExplain}
            disabled={isExplaining || !extractedText}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {isExplaining && (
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
            {isExplaining ? 'Generating Explanation...' : 'Explain Document'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <p className="font-medium">Unable to generate explanation</p>
          <p className="mt-0.5">{error}</p>
        </div>
      )}

      {exp && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 font-medium text-indigo-700">
                {data.languageName} ({data.language})
              </span>
              <span>Model: {data.model}</span>
            </div>

            <button
              type="button"
              onClick={handleListen}
              disabled={isGeneratingAudio}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-600 bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGeneratingAudio ? (
                <>
                  <svg
                    className="h-3.5 w-3.5 animate-spin text-white"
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
                  Generating Audio...
                </>
              ) : audioState && audioState.language === data.language ? (
                isPlaying ? 'Pause' : 'Resume'
              ) : (
                <>
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
                    />
                  </svg>
                  Listen
                </>
              )}
            </button>
          </div>

          {audioError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <p className="font-medium">Unable to generate audio</p>
              <p className="mt-0.5">{audioError}</p>
            </div>
          )}

          {audioState && (
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span className="font-medium text-emerald-700">
                  Voice Explanation ({audioState.language})
                </span>
                <span>
                  {audioState.model} &middot; {audioState.chunks}{' '}
                  {audioState.chunks === 1 ? 'chunk' : 'chunks'}
                </span>
              </div>
              <audio
                ref={audioRef}
                controls
                autoPlay
                src={audioState.url}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                className="w-full"
              >
                Your browser does not support audio playback.
              </audio>
            </div>
          )}

          <div className="rounded-xl border border-indigo-200 bg-white p-4">
            <h4 className="text-sm font-semibold text-slate-900">Simple Summary</h4>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {exp.simpleSummary || 'No summary returned.'}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <ListSection
              title="Important Points"
              items={exp.importantPoints}
              emptyText="No additional points highlighted."
              accent="slate"
            />
            <ListSection
              title="Important Dates & Deadlines"
              items={exp.importantDatesAndDeadlines}
              emptyText="No specific dates or deadlines mentioned."
              accent="indigo"
            />
            <ListSection
              title="Important Amounts"
              items={exp.importantAmounts}
              emptyText="No specific amounts mentioned."
              accent="emerald"
            />
            <ListSection
              title="Required Actions"
              items={exp.requiredActions}
              emptyText="No specific required actions stated."
              accent="amber"
            />
          </div>

          <ListSection
            title="Warnings"
            items={exp.warnings}
            emptyText="No warnings, fees, or penalties explicitly stated."
            accent="rose"
          />

          {exp.unclearInformation && exp.unclearInformation.length > 0 && (
            <ListSection
              title="Unclear / Unreadable Information"
              items={exp.unclearInformation}
              emptyText=""
              accent="amber"
            />
          )}

          <div className="rounded-xl border border-slate-300 bg-slate-100 p-4 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Disclaimer: </span>
            {exp.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}
