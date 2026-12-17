import React, { useRef, useState } from 'react';
import { parsePdfFile } from '../utils/pdfParser';
import {
  IconArrowRight,
  IconBook,
  IconClock,
  IconDownload,
  IconTrash,
  IconUpload,
  IconX,
} from './Icons.jsx';
import { PixelChick, PixelOwlMascot } from './PixelMascot.jsx';

const MASCOT_LINES = {
  xmas: { owl: 'Ho-ho-no timer!', chick: 'Happy review!' },
  meadow: { owl: 'No timer!', chick: 'You got this!' },
  night: { owl: 'Night owl mode!', chick: 'Stay sharp!' },
};

export default function PdfUploader({
  theme = 'xmas',
  savedDecks = [],
  pwaInstall,
  onDeckLoaded,
  onLoadSample,
  onOpenSavedDeck,
  onDeleteSavedDeck,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [progress, setProgress] = useState({ page: 0, totalPages: 0 });
  const [error, setError] = useState('');
  const [mode, setMode] = useState('practice');
  const [examMinutes, setExamMinutes] = useState(30);
  const [installDismissed, setInstallDismissed] = useState(false);

  const lines = MASCOT_LINES[theme] || MASCOT_LINES.xmas;

  const handleFile = async (file) => {
    if (!file) return;
    setError('');

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please upload a valid .pdf reviewer file.');
      return;
    }

    setIsParsing(true);
    setProgress({ page: 0, totalPages: 0 });

    try {
      const parsed = await parsePdfFile(file, (prog) => {
        setProgress(prog);
      });

      onDeckLoaded({
        title: parsed.title,
        questions: parsed.questions,
        hasAnswerKey: parsed.hasAnswerKey,
        selfCheckMode: !parsed.hasAnswerKey,
        totalPages: parsed.totalPages,
        studyMode: mode,
        examMinutes: mode === 'exam' ? examMinutes : null,
      });
    } catch (err) {
      setError(
        err?.message ||
          'Could not read that PDF. Check that it contains selectable text and try again.'
      );
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleFile(droppedFile);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 sm:pt-11 pb-24 sm:pb-32 flex flex-col items-center">
      {/* Compact Install Banner on Mobile / Desktop when installable */}
      {pwaInstall?.canNativeInstall && !installDismissed && (
        <div
          className="w-full mb-4 px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2.5 animate-fade-up"
          style={{
            backgroundColor: 'var(--q-surface)',
            borderColor: 'var(--q-border)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <PixelOwlMascot theme={theme} size={24} />
            <span className="text-xs font-medium truncate">
              Install Quixam for full-screen offline studying
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => pwaInstall.promptInstall()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--q-accent)',
                color: 'var(--q-accent-fg)',
              }}
            >
              <IconDownload size={12} />
              <span>Install</span>
            </button>
            <button
              type="button"
              onClick={() => setInstallDismissed(true)}
              aria-label="Dismiss install banner"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--q-ink-muted)' }}
            >
              <IconX size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Bold Hero Headline */}
      <div className="text-center max-w-xl mx-auto mb-5 sm:mb-7">
        <h1
          className="text-[28px] sm:text-5xl font-extrabold tracking-tight leading-[1.14]"
          style={{ letterSpacing: '-0.03em' }}
        >
          The PDF reviewer
          <br />
          that makes it{' '}
          <span
            className="inline-block px-2 sm:px-2.5 py-0.5 rounded-lg"
            style={{
              backgroundColor: 'var(--q-highlight)',
              color: 'var(--q-highlight-ink)',
            }}
          >
            stick.
          </span>
        </h1>
        <p
          className="mt-3 text-sm sm:text-base leading-relaxed max-w-md sm:max-w-lg mx-auto"
          style={{ color: 'var(--q-ink-muted)' }}
        >
          Drop any study PDF and practice locally in your browser. Auto-detects
          bold, highlighted, colored, or answer-keyed choices.
        </p>
      </div>

      {/* Main Upload Card */}
      <div className="q-card w-full p-4 sm:p-6 space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
          aria-label="Upload PDF reviewer file"
        />

        {/* Dropzone (non-interactive outer drop target so inner buttons stay accessible) */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`rounded-xl border-[1.5px] border-dashed p-5 sm:p-8 text-center transition-colors ${
            isParsing ? 'pointer-events-none opacity-85' : ''
          }`}
          style={{
            borderColor: isDragging
              ? 'var(--q-accent)'
              : 'var(--q-border-strong)',
            backgroundColor: isDragging
              ? 'var(--q-accent-soft)'
              : 'color-mix(in srgb, var(--q-surface-muted) 45%, var(--q-surface))',
          }}
        >
          <div
            className="mx-auto mb-3 w-11 h-11 rounded-xl flex items-center justify-center border"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border)',
              color: 'var(--q-ink)',
            }}
          >
            <IconUpload size={20} />
          </div>

          {isParsing ? (
            <div className="space-y-2.5 max-w-xs mx-auto">
              <p className="text-sm font-semibold">Reading your PDF reviewer…</p>
              <p
                className="text-xs font-mono tabular-nums"
                style={{ color: 'var(--q-ink-muted)' }}
              >
                {progress.totalPages > 0
                  ? `Scanning page ${progress.page} of ${progress.totalPages}`
                  : 'Initializing PDF parser…'}
              </p>
              <div
                className="w-full h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--q-surface-muted)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    backgroundColor: 'var(--q-accent)',
                    width:
                      progress.totalPages > 0
                        ? `${Math.round(
                            (progress.page / progress.totalPages) * 100
                          )}%`
                        : '28%',
                  }}
                />
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm sm:text-base font-semibold">
                <span className="hidden sm:inline">
                  Drag &amp; drop your <span className="font-mono">.pdf</span>{' '}
                  reviewer here
                </span>
                <span className="sm:hidden">
                  Select a <span className="font-mono">.pdf</span> reviewer to start
                </span>
              </p>
              <p
                className="mt-1 text-xs"
                style={{ color: 'var(--q-ink-muted)' }}
              >
                <span className="hidden sm:inline">
                  Supports bold, highlighted, colored, or answer-keyed PDFs
                </span>
                <span className="sm:hidden">
                  100% private • runs offline on your phone
                </span>
              </p>

              <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() => fileInputRef.current?.click()}
                  className="q-btn-primary w-full sm:w-auto"
                >
                  <span>Upload PDF</span>
                  <IconArrowRight size={15} />
                </button>
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() =>
                    onLoadSample({
                      studyMode: mode,
                      examMinutes: mode === 'exam' ? examMinutes : null,
                    })
                  }
                  className="q-btn-secondary w-full sm:w-auto"
                >
                  <PixelOwlMascot theme={theme} size={18} />
                  <span>Try sample deck</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Mode Selector Row (Full-width segmented control on mobile) */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 text-xs"
          style={{ color: 'var(--q-ink-muted)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 w-full sm:w-auto">
            <span className="font-medium hidden sm:inline">Session mode:</span>
            <div
              className="grid grid-cols-2 sm:inline-flex p-0.5 rounded-xl border w-full sm:w-auto"
              style={{
                backgroundColor: 'var(--q-surface-muted)',
                borderColor: 'var(--q-border)',
              }}
            >
              <button
                type="button"
                onClick={() => setMode('practice')}
                className="min-h-[38px] sm:min-h-[30px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    mode === 'practice' ? 'var(--q-surface)' : 'transparent',
                  color:
                    mode === 'practice' ? 'var(--q-ink)' : 'var(--q-ink-muted)',
                }}
              >
                Untimed Practice
              </button>
              <button
                type="button"
                onClick={() => setMode('exam')}
                className="min-h-[38px] sm:min-h-[30px] inline-flex items-center justify-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    mode === 'exam' ? 'var(--q-surface)' : 'transparent',
                  color:
                    mode === 'exam' ? 'var(--q-ink)' : 'var(--q-ink-muted)',
                }}
              >
                <IconClock size={13} />
                <span>Mock Exam</span>
              </button>
            </div>
          </div>

          {mode === 'exam' ? (
            <div className="flex items-center justify-between sm:justify-end gap-1.5">
              <span>Timer:</span>
              <div className="flex items-center gap-1.5">
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setExamMinutes(m)}
                    className="font-mono min-h-[34px] sm:min-h-[26px] px-2.5 py-0.5 rounded-lg border text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor:
                        examMinutes === m
                          ? 'var(--q-accent)'
                          : 'var(--q-surface)',
                      color:
                        examMinutes === m
                          ? 'var(--q-accent-fg)'
                          : 'var(--q-ink)',
                      borderColor:
                        examMinutes === m
                          ? 'var(--q-accent)'
                          : 'var(--q-border)',
                    }}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <span className="text-center sm:text-right">
              Instant feedback &amp; explanations
            </span>
          )}
        </div>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border px-4 py-3 text-xs leading-relaxed animate-fade-up"
            style={{
              backgroundColor: 'var(--q-error-soft)',
              borderColor: 'var(--q-error-border)',
              color: 'var(--q-error)',
            }}
          >
            <strong className="font-semibold">Unable to parse PDF:</strong>{' '}
            {error}
          </div>
        )}
      </div>

      {/* Saved Decks Library */}
      {savedDecks.length > 0 && (
        <section className="w-full mt-5 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2
              className="text-xs font-semibold flex items-center gap-1.5"
              style={{ color: 'var(--q-ink-muted)' }}
            >
              <IconBook size={14} />
              <span>Your saved decks ({savedDecks.length})</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {savedDecks.map((deck) => (
              <div
                key={deck.id}
                className="q-card px-3.5 py-3 flex items-center justify-between gap-2.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    onOpenSavedDeck(deck, {
                      studyMode: mode,
                      examMinutes: mode === 'exam' ? examMinutes : null,
                    })
                  }
                  className="flex-1 min-w-0 text-left cursor-pointer group py-0.5"
                >
                  <div className="text-sm font-semibold truncate group-hover:underline underline-offset-2">
                    {deck.title}
                  </div>
                  <div
                    className="mt-1 flex items-center gap-2 text-xs font-mono tabular-nums"
                    style={{ color: 'var(--q-ink-muted)' }}
                  >
                    <span>{deck.questionCount} Qs</span>
                    {deck.bestAccuracy !== null && (
                      <span
                        className="px-1.5 py-0.5 rounded font-semibold"
                        style={{
                          backgroundColor: 'var(--q-success-soft)',
                          color: 'var(--q-success)',
                        }}
                      >
                        Best {deck.bestAccuracy}%
                      </span>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteSavedDeck(deck.id)}
                  title="Remove saved deck"
                  aria-label={`Remove ${deck.title}`}
                  className="w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  style={{ color: 'var(--q-ink-muted)' }}
                >
                  <IconTrash size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Mobile Compact Mascot Duo */}
      <div className="mt-8 flex sm:hidden items-end justify-center gap-5 select-none">
        <div className="flex flex-col items-center">
          <div
            className="mb-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shadow-sm"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border-strong)',
              color: 'var(--q-ink)',
            }}
          >
            {lines.owl}
          </div>
          <PixelOwlMascot theme={theme} size={40} className="animate-soft-hop" />
        </div>
        <div className="flex flex-col items-center">
          <div
            className="mb-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shadow-sm"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border-strong)',
              color: 'var(--q-ink)',
            }}
          >
            {lines.chick}
          </div>
          <PixelChick theme={theme} size={30} />
        </div>
      </div>

      {/* Desktop Mascot Duo Sitting Above the Pixel Meadow */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none hidden sm:flex items-end gap-5">
        <div className="flex flex-col items-center">
          <div
            className="mb-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shadow-sm"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border-strong)',
              color: 'var(--q-ink)',
            }}
          >
            {lines.owl}
          </div>
          <PixelOwlMascot theme={theme} size={46} className="animate-soft-hop" />
        </div>

        <div className="flex flex-col items-center">
          <div
            className="mb-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shadow-sm"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border-strong)',
              color: 'var(--q-ink)',
            }}
          >
            {lines.chick}
          </div>
          <PixelChick theme={theme} size={34} />
        </div>
      </div>
    </div>
  );
}
