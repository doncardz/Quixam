import React, { useState } from 'react';
import { buildAnswerExplanation } from '../utils/pdfParser';
import {
  IconCheck,
  IconCopy,
  IconFlag,
  IconPrinter,
  IconRefresh,
  IconShuffle,
  IconUpload,
} from './Icons.jsx';
import { PixelOwlMascot } from './PixelMascot.jsx';

function getRank(accuracy, theme) {
  if (accuracy >= 95)
    return {
      grade: 'S',
      label: theme === 'xmas' ? 'Holiday Honor Roll' : 'Mastery Scholar',
      tone: 'success',
    };
  if (accuracy >= 80) return { grade: 'A', label: 'Exam Ready', tone: 'success' };
  if (accuracy >= 65) return { grade: 'B', label: 'Solid Progress', tone: 'accent' };
  if (accuracy >= 50) return { grade: 'C', label: 'Keep Practicing', tone: 'warn' };
  return { grade: 'D', label: 'Review Recommended', tone: 'error' };
}

export default function ResultScreen({
  theme = 'xmas',
  deckTitle,
  questions,
  selectedAnswers,
  selfCheckMarks,
  flaggedIds = {},
  onRetryMissed,
  onShuffleReplayAll,
  onPlayAgainNewPdf,
}) {
  const [copied, setCopied] = useState(false);

  const total = questions.length;
  let correctCount = 0;
  let wrongCount = 0;
  const reviewItems = [];

  for (const q of questions) {
    const picked = selectedAnswers[q.id] || null;
    const isSelfCheck = !q.correctAnswer;
    const isFlagged = Boolean(flaggedIds[q.id]);

    let isCorrectItem = false;
    let reason = '';

    if (isSelfCheck) {
      if (selfCheckMarks[q.id] === 'correct') {
        isCorrectItem = true;
      } else {
        reason =
          selfCheckMarks[q.id] === 'review' ? 'Marked for Review' : 'Unanswered';
      }
    } else if (picked === q.correctAnswer) {
      isCorrectItem = true;
    } else {
      reason = picked ? 'Incorrect' : 'Unanswered';
    }

    if (isCorrectItem) {
      correctCount += 1;
      if (isFlagged) {
        reviewItems.push({
          ...q,
          userAnswer: picked,
          reason: 'Flagged',
          isFlaggedOnly: true,
        });
      }
    } else {
      wrongCount += 1;
      reviewItems.push({
        ...q,
        userAnswer: picked,
        reason: isFlagged ? `${reason} • Flagged` : reason,
        isFlaggedOnly: false,
      });
    }
  }

  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const totalXp = correctCount * 100;
  const rank = getRank(accuracy, theme);

  const getOptionText = (q, letter) => {
    if (!letter) return 'No answer selected';
    const found = q.options.find((o) => o.letter === letter);
    return found ? `[${letter}] ${found.text}` : `[${letter}]`;
  };

  const handleCopyCramSheet = async () => {
    const lines = [
      `# ${deckTitle} — Review Cram Sheet`,
      `Score: ${correctCount}/${total} (${accuracy}%)`,
      '',
      ...reviewItems.map((item) => {
        const exp = buildAnswerExplanation(item, item.userAnswer);
        return [
          `Q${item.number}: ${item.question}`,
          item.correctAnswer
            ? `Correct: ${getOptionText(item, item.correctAnswer)}`
            : `Your pick: ${getOptionText(item, item.userAnswer)}`,
          exp ? `Note: ${exp}` : '',
          '',
        ]
          .filter(Boolean)
          .join('\n');
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const rankBg =
    rank.tone === 'success'
      ? 'var(--q-success-soft)'
      : rank.tone === 'error'
      ? 'var(--q-error-soft)'
      : rank.tone === 'warn'
      ? 'var(--q-warn-soft)'
      : 'var(--q-accent-soft)';
  const rankColor =
    rank.tone === 'success'
      ? 'var(--q-success)'
      : rank.tone === 'error'
      ? 'var(--q-error)'
      : rank.tone === 'warn'
      ? 'var(--q-warn)'
      : 'var(--q-accent)';

  return (
    <div className="w-full max-w-3xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 pb-16 safe-bottom flex flex-col gap-5">
      {/* Score Summary Folio */}
      <section className="q-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PixelOwlMascot theme={theme} size={44} />
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight truncate">
                {rank.label}
              </h1>
              <p
                className="text-xs mt-0.5 truncate"
                style={{ color: 'var(--q-ink-muted)' }}
              >
                {deckTitle} • {total} Qs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div
                className="text-[11px]"
                style={{ color: 'var(--q-ink-muted)' }}
              >
                Accuracy
              </div>
              <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
                {accuracy}%
              </div>
            </div>
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center font-mono text-lg sm:text-xl font-bold"
              style={{
                backgroundColor: rankBg,
                borderColor: rankColor,
                color: rankColor,
              }}
            >
              {rank.grade}
            </div>
          </div>
        </div>

        {/* Proportional Result Bar */}
        <div className="space-y-2">
          <div
            className="h-2.5 w-full rounded-full overflow-hidden flex gap-1"
            style={{ backgroundColor: 'var(--q-surface-muted)' }}
          >
            {correctCount > 0 && (
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(correctCount / total) * 100}%`,
                  backgroundColor: 'var(--q-success)',
                }}
              />
            )}
            {wrongCount > 0 && (
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(wrongCount / total) * 100}%`,
                  backgroundColor: 'var(--q-error)',
                }}
              />
            )}
          </div>
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums"
            style={{ color: 'var(--q-ink-muted)' }}
          >
            <span>
              {correctCount} correct • {wrongCount} missed
            </span>
            <span>{totalXp} XP earned</span>
          </div>
        </div>

        {/* Mobile-friendly Action Stack */}
        <div
          className="pt-4 border-t flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 no-print"
          style={{ borderColor: 'var(--q-border)' }}
        >
          {reviewItems.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryMissed(reviewItems)}
              className="q-btn-primary w-full sm:w-auto"
            >
              <IconRefresh size={15} />
              <span>Retry missed &amp; flagged ({reviewItems.length})</span>
            </button>
          )}

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            {onShuffleReplayAll && (
              <button
                type="button"
                onClick={onShuffleReplayAll}
                className="q-btn-secondary w-full sm:w-auto"
              >
                <IconShuffle size={15} />
                <span>Shuffle</span>
              </button>
            )}
            {reviewItems.length > 0 && (
              <button
                type="button"
                onClick={handleCopyCramSheet}
                className="q-btn-secondary w-full sm:w-auto"
              >
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                <span>{copied ? 'Copied!' : 'Copy sheet'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 sm:ml-auto">
            {reviewItems.length > 0 && (
              <button
                type="button"
                onClick={() => window.print()}
                className="q-btn-ghost"
              >
                <IconPrinter size={14} />
                <span>Print</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPlayAgainNewPdf}
              className="q-btn-ghost"
            >
              <IconUpload size={14} />
              <span>New PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* Review Log */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold">
            Review log ({reviewItems.length}{' '}
            {reviewItems.length === 1 ? 'item' : 'items'})
          </h2>
        </div>

        {reviewItems.length === 0 ? (
          <div
            className="q-card p-6 text-center space-y-1.5"
            style={{
              backgroundColor: 'var(--q-success-soft)',
              borderColor: 'var(--q-success-border)',
            }}
          >
            <p
              className="text-sm font-bold"
              style={{ color: 'var(--q-success)' }}
            >
              Flawless session — zero missed or flagged items!
            </p>
            <p className="text-xs" style={{ color: 'var(--q-ink-muted)' }}>
              Shuffle and replay to test recall in a fresh order, or upload your
              next reviewer.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviewItems.map((item) => (
              <article key={item.id} className="q-card p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-xs font-semibold px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: 'var(--q-surface-muted)',
                      color: 'var(--q-ink-muted)',
                    }}
                  >
                    Q-{String(item.number).padStart(2, '0')}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: item.isFlaggedOnly
                        ? 'var(--q-warn-soft)'
                        : 'var(--q-error-soft)',
                      color: item.isFlaggedOnly
                        ? 'var(--q-warn)'
                        : 'var(--q-error)',
                    }}
                  >
                    {item.isFlaggedOnly && <IconFlag size={11} filled />}
                    {item.reason}
                  </span>
                </div>

                <p className="text-[15px] sm:text-sm font-semibold leading-relaxed">
                  {item.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div
                    className="p-2.5 rounded-lg border"
                    style={{
                      backgroundColor: item.isFlaggedOnly
                        ? 'var(--q-surface-muted)'
                        : 'var(--q-error-soft)',
                      borderColor: item.isFlaggedOnly
                        ? 'var(--q-border)'
                        : 'var(--q-error-border)',
                    }}
                  >
                    <strong
                      style={{
                        color: item.isFlaggedOnly
                          ? 'var(--q-ink)'
                          : 'var(--q-error)',
                      }}
                    >
                      Your answer:
                    </strong>{' '}
                    {getOptionText(item, item.userAnswer)}
                  </div>

                  {item.correctAnswer && (
                    <div
                      className="p-2.5 rounded-lg border"
                      style={{
                        backgroundColor: 'var(--q-success-soft)',
                        borderColor: 'var(--q-success-border)',
                      }}
                    >
                      <strong style={{ color: 'var(--q-success)' }}>
                        Correct answer:
                      </strong>{' '}
                      {getOptionText(item, item.correctAnswer)}
                    </div>
                  )}
                </div>

                <p
                  className="text-xs sm:text-sm leading-relaxed"
                  style={{ color: 'var(--q-ink-muted)' }}
                >
                  <strong style={{ color: 'var(--q-ink)' }}>Why:</strong>{' '}
                  {buildAnswerExplanation(item, item.userAnswer)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
