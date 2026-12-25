import { useEffect, useRef, useState } from 'react';
import { explainDocument, generateExplanationAudio } from '../../services/api.js';

const EXPLANATION_LANGUAGES = [
  { code: 'te-IN', label: 'Telugu (తెలుగు)', native: 'తెలుగు', name: 'Telugu' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)', native: 'हिन्दी', name: 'Hindi' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', native: 'தமிழ்', name: 'Tamil' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)', native: 'ಕನ್ನಡ', name: 'Kannada' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)', native: 'മലയാളം', name: 'Malayalam' },
];

const SECTION_THEMES = {
  blue: {
    card: 'border-blue-100 bg-white hover:border-blue-200',
    iconBg: 'bg-blue-50 text-blue-600',
    bullet: 'bg-blue-500',
  },
  violet: {
    card: 'border-violet-100 bg-white hover:border-violet-200',
    iconBg: 'bg-violet-50 text-violet-600',
    bullet: 'bg-violet-500',
  },
  emerald: {
    card: 'border-emerald-100 bg-white hover:border-emerald-200',
    iconBg: 'bg-emerald-50 text-emerald-600',
    bullet: 'bg-emerald-500',
  },
  amber: {
    card: 'border-amber-100 bg-white hover:border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600',
    bullet: 'bg-amber-500',
  },
  rose: {
    card: 'border-rose-200/80 bg-rose-50/40',
    iconBg: 'bg-rose-100 text-rose-600',
    bullet: 'bg-rose-500',
  },
};

function DetailCard({ title, items, emptyText, theme = 'blue', icon }) {
  const styles = SECTION_THEMES[theme] || SECTION_THEMES.blue;

  return (
    <div className={`rounded-2xl border p-5 shadow-xs transition duration-200 ${styles.card}`}>
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${styles.iconBg}`}>
          <svg
            className="h-4.5 w-4.5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.9}
            stroke="currentColor"
            aria-hidden="true"
          >
            {icon}
          </svg>
        </div>
        <h4 className="text-sm font-bold text-slate-900 sm:text-base">{title}</h4>
      </div>

      {items && items.length > 0 ? (
        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
          {items.map((item, idx) => (
            <li key={`${title}-${idx}`} className="flex items-start gap-2.5">
              <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${styles.bullet}`} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-400">{emptyText}</p>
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
  const activeLanguageInfo = EXPLANATION_LANGUAGES.find((l) => l.code === data?.language);

  return (
    <div className="space-y-6">
      {/* Language Selector & Action Panel */}
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/60 via-white to-violet-50/60 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">
              Explain in your language
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Select a language below to get a simple, easy-to-follow summary of this document.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExplain}
            disabled={isExplaining || !extractedText}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:from-blue-700 hover:to-violet-700 hover:shadow-lg disabled:translate-y-0 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
          >
            {isExplaining ? (
              <>
                <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Creating explanation...
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                  />
                </svg>
                Explain Document
              </>
            )}
          </button>
        </div>

        {/* Modern Pill Language Selector */}
        <div
          role="radiogroup"
          aria-label="Select explanation language"
          className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
        >
          {EXPLANATION_LANGUAGES.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isExplaining}
                onClick={() => setLanguage(lang.code)}
                className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-center transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isSelected
                    ? 'border-blue-500 bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                <span className="text-sm font-semibold">{lang.native}</span>
                <span
                  className={`text-[11px] ${
                    isSelected ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {lang.name}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="animate-fade-in-up mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <svg className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <div>
              <p className="font-semibold">Unable to generate explanation</p>
              <p className="mt-0.5 text-rose-600">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Explanation Results */}
      {exp && (
        <div className="animate-fade-in-up space-y-5">
          {/* Modern Voice Player Bar */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={handleListen}
                  disabled={isGeneratingAudio}
                  aria-label={
                    audioState && audioState.language === data.language
                      ? isPlaying
                        ? 'Pause voice explanation'
                        : 'Resume voice explanation'
                      : 'Listen to voice explanation'
                  }
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-blue-600/25 transition hover:scale-105 hover:from-blue-700 hover:to-violet-700 disabled:scale-100 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isGeneratingAudio ? (
                    <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                  ) : audioState && audioState.language === data.language && isPlaying ? (
                    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6.75 5.25a.75.75 0 01.75-.75H9a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H7.5a.75.75 0 01-.75-.75V5.25zm7.5 0A.75.75 0 0115 4.5h1.5a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H15a.75.75 0 01-.75-.75V5.25z" />
                    </svg>
                  ) : (
                    <svg className="ml-0.5 h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                    </svg>
                  )}
                </button>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      Listen to Explanation
                    </p>
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {activeLanguageInfo
                        ? `${activeLanguageInfo.native} · ${data.languageName}`
                        : data.languageName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {isGeneratingAudio
                      ? 'Preparing voice narration...'
                      : audioState && audioState.language === data.language
                        ? isPlaying
                          ? 'Playing aloud — click to pause anytime.'
                          : 'Paused — click to resume playback.'
                        : 'Click play to hear this explanation spoken clearly in your chosen language.'}
                  </p>
                </div>
              </div>

              {/* Subtle animated equalizer */}
              <div className="flex h-7 items-end gap-1 self-start sm:self-center" aria-hidden="true">
                {[0, 0.15, 0.3, 0.1, 0.25].map((delay, idx) => (
                  <span
                    key={idx}
                    style={{ animationDelay: `${delay}s` }}
                    className={`w-1.5 rounded-full transition-all duration-200 ${
                      isPlaying
                        ? 'eq-bar h-6 bg-gradient-to-t from-blue-600 to-violet-500'
                        : 'eq-bar-paused h-4 bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {audioError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
              >
                {audioError}
              </div>
            )}

            {audioState && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <audio
                  ref={audioRef}
                  controls
                  autoPlay
                  src={audioState.url}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  className="h-10 w-full rounded-lg"
                >
                  Your browser does not support audio playback.
                </audio>
              </div>
            )}
          </div>

          {/* Highlighted Summary Card */}
          <div className="relative overflow-hidden rounded-2xl border border-blue-200/80 bg-white p-6 shadow-sm sm:p-7">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600" />
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-violet-50 text-blue-600 ring-1 ring-blue-100">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.9} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
                </svg>
              </div>
              <h4 className="text-base font-bold text-slate-900 sm:text-lg">
                Simple Summary
              </h4>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700 sm:text-base sm:leading-8">
              {exp.simpleSummary || 'No summary returned.'}
            </p>
          </div>

          {/* Organized Detail Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            <DetailCard
              title="Important Points"
              items={exp.importantPoints}
              emptyText="No additional points highlighted."
              theme="blue"
              icon={
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              }
            />
            <DetailCard
              title="Important Dates & Deadlines"
              items={exp.importantDatesAndDeadlines}
              emptyText="No specific dates or deadlines mentioned."
              theme="violet"
              icon={
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              }
            />
            <DetailCard
              title="Important Amounts"
              items={exp.importantAmounts}
              emptyText="No specific amounts mentioned."
              theme="emerald"
              icon={
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 8.25H9m6 3H9m3 6l-3-3h1.5a3 3 0 100-6M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              }
            />
            <DetailCard
              title="Required Actions"
              items={exp.requiredActions}
              emptyText="No specific required actions stated."
              theme="amber"
              icon={
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              }
            />
          </div>

          <DetailCard
            title="Warnings"
            items={exp.warnings}
            emptyText="No warnings, fees, or penalties explicitly stated."
            theme="rose"
            icon={
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            }
          />

          {exp.unclearInformation && exp.unclearInformation.length > 0 && (
            <DetailCard
              title="Unclear / Unreadable Information"
              items={exp.unclearInformation}
              emptyText=""
              theme="amber"
              icon={
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
              }
            />
          )}

          {/* Subtle Informational Disclaimer */}
          <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-5 py-4 text-xs leading-relaxed text-slate-600">
            <svg className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
            </svg>
            <p>
              <span className="font-semibold text-slate-800">Disclaimer: </span>
              {exp.disclaimer}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
