import React, { useCallback, useEffect, useRef, useState } from 'react';
import { buildAnswerExplanation } from '../utils/pdfParser';
import { playSfx } from '../utils/soundEffects';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconEdit,
  IconFlag,
  IconGrid,
  IconHelp,
  IconSparkle,
  IconX,
} from './Icons.jsx';
import { PixelOwlMascot } from './PixelMascot.jsx';

function formatClock(totalSeconds) {
  const mins = Math.floor(Math.max(0, totalSeconds) / 60);
  const secs = Math.max(0, totalSeconds) % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function QuizArena({
  theme = 'xmas',
  questions,
  currentIndex,
  selectedAnswers,
  selfCheckMarks,
  revealedHints,
  flaggedIds = {},
  studyMode = 'practice',
  examSecondsLeft = null,
  soundEnabled,
  onSelectAnswer,
  onSelfCheckMark,
  onApplyAnswerKey,
  onFixQuestionAnswer,
  onToggleHint,
  onToggleFlag,
  onNavigate,
  onFinish,
}) {
  const [feedbackAnim, setFeedbackAnim] = useState(null);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [keyEditorOpen, setKeyEditorOpen] = useState(false);
  const [quickFixOpen, setQuickFixOpen] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');
  const touchStartRef = useRef(null);

  const question = questions[currentIndex];
  const total = questions.length;
  const selectedLetter = selectedAnswers[question.id] || null;
  const selfMark = selfCheckMarks[question.id] || null;
  const isHintOpen = Boolean(revealedHints[question.id]);
  const isFlagged = Boolean(flaggedIds[question.id]);
  const isSelfCheckItem = !question.correctAnswer;
  const isExamMode = studyMode === 'exam';

  const getQuestionStatus = (q) => {
    const picked = selectedAnswers[q.id];
    if (isExamMode) {
      return picked ? 'selected' : 'unanswered';
    }
    const itemSelfCheck = !q.correctAnswer;
    if (itemSelfCheck) {
      if (selfCheckMarks[q.id] === 'correct') return 'correct';
      if (selfCheckMarks[q.id] === 'review') return 'wrong';
      if (picked) return 'selected';
      return 'unanswered';
    }
    if (!picked) return 'unanswered';
    return picked === q.correctAnswer ? 'correct' : 'wrong';
  };

  let correctCount = 0;
  let wrongCount = 0;
  let answeredCount = 0;
  let streak = 0;

  for (const q of questions) {
    const status = getQuestionStatus(q);
    if (status === 'correct') {
      answeredCount += 1;
      correctCount += 1;
      streak += 1;
    } else if (status === 'wrong') {
      answeredCount += 1;
      wrongCount += 1;
      streak = 0;
    } else if (status === 'selected') {
      answeredCount += 1;
    }
  }
  const xp = correctCount * 100;

  useEffect(() => {
    setFeedbackAnim(null);
    setQuickFixOpen(false);
  }, [currentIndex]);

  const handleOptionClick = useCallback(
    (letter) => {
      if (!isExamMode && !isSelfCheckItem && selectedLetter) {
        return;
      }

      onSelectAnswer(question.id, letter);

      if (isExamMode || isSelfCheckItem) {
        playSfx('click', soundEnabled);
        return;
      }

      if (letter === question.correctAnswer) {
        setFeedbackAnim({ id: question.id, type: 'correct' });
        playSfx('correct', soundEnabled);
      } else {
        setFeedbackAnim({ id: question.id, type: 'wrong' });
        playSfx('wrong', soundEnabled);
      }
    },
    [
      isExamMode,
      isSelfCheckItem,
      selectedLetter,
      onSelectAnswer,
      question,
      soundEnabled,
    ]
  );

  // Keyboard shortcuts (desktop)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }

      const key = e.key.toUpperCase();

      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        playSfx('click', soundEnabled);
        onNavigate(currentIndex - 1);
        return;
      }
      if (e.key === 'ArrowRight' && currentIndex < total - 1) {
        playSfx('click', soundEnabled);
        onNavigate(currentIndex + 1);
        return;
      }
      if (key === 'H' && !isExamMode) {
        playSfx(isHintOpen ? 'click' : 'hint', soundEnabled);
        onToggleHint(question.id);
        return;
      }
      if (key === 'F') {
        playSfx('click', soundEnabled);
        onToggleFlag(question.id);
        return;
      }
      if (e.key === 'Escape') {
        setJumpOpen(false);
        setQuickFixOpen(false);
        return;
      }

      const numIdx = ['1', '2', '3', '4', '5', '6'].indexOf(key);
      if (numIdx !== -1 && question.options[numIdx]) {
        handleOptionClick(question.options[numIdx].letter);
        return;
      }
      const matchedOpt = question.options.find((o) => o.letter === key);
      if (matchedOpt) {
        handleOptionClick(matchedOpt.letter);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentIndex,
    total,
    question,
    isHintOpen,
    isExamMode,
    soundEnabled,
    onNavigate,
    onToggleHint,
    onToggleFlag,
    handleOptionClick,
  ]);

  // Horizontal touch swipe between questions (ignores vertical scroll)
  const handleTouchStart = (e) => {
    const t = e.touches?.[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.65) {
      if (dx < 0 && currentIndex < total - 1) {
        playSfx('click', soundEnabled);
        onNavigate(currentIndex + 1);
      } else if (dx > 0 && currentIndex > 0) {
        playSfx('click', soundEnabled);
        onNavigate(currentIndex - 1);
      }
    }
  };

  const handleSelfGrade = (status) => {
    onSelfCheckMark(question.id, status);
    setFeedbackAnim({
      id: question.id,
      type: status === 'correct' ? 'correct' : 'wrong',
    });
    playSfx(status === 'correct' ? 'correct' : 'wrong', soundEnabled);
  };

  const isCorrect =
    !isExamMode &&
    !isSelfCheckItem &&
    selectedLetter &&
    selectedLetter === question.correctAnswer;
  const isWrong =
    !isExamMode &&
    !isSelfCheckItem &&
    selectedLetter &&
    selectedLetter !== question.correctAnswer;

  const answerExplanation =
    !isExamMode && !isSelfCheckItem && selectedLetter
      ? buildAnswerExplanation(question, selectedLetter)
      : '';

  let mascotBubble = null;
  if (streak >= 3) {
    mascotBubble =
      theme === 'xmas' ? `Ho-ho ${streak}x streak!` : `${streak}x streak!`;
  } else if (isCorrect) {
    mascotBubble = theme === 'xmas' ? 'Nice gift!' : 'Spot on!';
  } else if (isWrong) {
    mascotBubble = 'Review & keep going!';
  }

  const renderJumpGrid = () => (
    <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-1.5 max-h-56 sm:max-h-40 overflow-y-auto pr-0.5">
      {questions.map((q, idx) => {
        const status = getQuestionStatus(q);
        const flagged = Boolean(flaggedIds[q.id]);
        let bg = 'var(--q-surface)';
        let fg = 'var(--q-ink)';
        let border = 'var(--q-border)';

        if (status === 'correct') {
          bg = 'var(--q-success)';
          fg = '#ffffff';
          border = 'var(--q-success)';
        } else if (status === 'wrong') {
          bg = 'var(--q-error)';
          fg = '#ffffff';
          border = 'var(--q-error)';
        } else if (status === 'selected') {
          bg = 'var(--q-accent)';
          fg = 'var(--q-accent-fg)';
          border = 'var(--q-accent)';
        }

        return (
          <button
            key={q.id}
            type="button"
            onClick={() => {
              playSfx('click', soundEnabled);
              onNavigate(idx);
              setJumpOpen(false);
            }}
            className="relative h-11 sm:h-8 rounded-xl sm:rounded-lg border font-mono text-xs font-semibold tabular-nums transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: bg,
              color: fg,
              borderColor: idx === currentIndex ? 'var(--q-ink)' : border,
              boxShadow:
                idx === currentIndex ? '0 0 0 2px var(--q-ring)' : 'none',
            }}
          >
            {idx + 1}
            {flagged && (
              <span
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border border-white"
                style={{ backgroundColor: 'var(--q-warn)' }}
              />
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <div className="w-full max-w-3xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-7 pb-28 sm:pb-14 flex flex-col gap-3.5 sm:gap-4">
        {/* TOP PROGRESS STRIP */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center flex-wrap gap-2">
              <span className="font-mono font-semibold text-sm tabular-nums">
                {currentIndex + 1} / {total}
              </span>

              {!isExamMode ? (
                <>
                  <span
                    className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums"
                    style={{ color: 'var(--q-success)' }}
                    title="Correct answers"
                  >
                    <IconCheck size={14} />
                    {correctCount}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums"
                    style={{ color: 'var(--q-error)' }}
                    title="Wrong answers"
                  >
                    <IconX size={14} />
                    {wrongCount}
                  </span>
                  <span
                    className="font-mono font-semibold px-2 py-0.5 rounded-full tabular-nums"
                    style={{
                      backgroundColor: 'var(--q-surface-muted)',
                      color: 'var(--q-ink-muted)',
                    }}
                  >
                    {xp} XP
                  </span>
                  {streak >= 2 && (
                    <span
                      className="inline-flex items-center gap-1 font-mono font-semibold px-2 py-0.5 rounded-full animate-fade-up"
                      style={{
                        backgroundColor: 'var(--q-highlight)',
                        color: 'var(--q-highlight-ink)',
                      }}
                    >
                      <IconSparkle size={12} />
                      {streak}x
                    </span>
                  )}
                </>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 font-mono font-semibold px-2.5 py-0.5 rounded-full tabular-nums"
                  style={{
                    backgroundColor:
                      examSecondsLeft !== null && examSecondsLeft <= 120
                        ? 'var(--q-error-soft)'
                        : 'var(--q-surface-muted)',
                    color:
                      examSecondsLeft !== null && examSecondsLeft <= 120
                        ? 'var(--q-error)'
                        : 'var(--q-ink)',
                  }}
                >
                  <IconClock size={13} />
                  {examSecondsLeft !== null
                    ? formatClock(examSecondsLeft)
                    : 'Exam'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playSfx('click', soundEnabled);
                  onToggleFlag(question.id);
                }}
                aria-pressed={isFlagged}
                title="Bookmark question for review (F)"
                className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                style={{
                  backgroundColor: isFlagged
                    ? 'var(--q-warn-soft)'
                    : 'var(--q-surface)',
                  borderColor: isFlagged
                    ? 'var(--q-warn-border)'
                    : 'var(--q-border)',
                  color: isFlagged ? 'var(--q-warn)' : 'var(--q-ink-muted)',
                }}
              >
                <IconFlag size={13} filled={isFlagged} />
                <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('click', soundEnabled);
                  setJumpOpen((o) => !o);
                }}
                aria-expanded={jumpOpen}
                className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                style={{
                  backgroundColor: jumpOpen
                    ? 'var(--q-surface-muted)'
                    : 'var(--q-surface)',
                  borderColor: 'var(--q-border)',
                  color: 'var(--q-ink)',
                }}
              >
                <IconGrid size={13} />
                <span>Jump</span>
              </button>
            </div>
          </div>

          {/* Scantron Segmented Progress Strip */}
          <div
            className={`w-full flex items-center ${total > 40 ? 'gap-0.5' : 'gap-1'}`}
            role="group"
            aria-label="Quiz progress bar"
          >
            {questions.map((q, idx) => {
              const status = getQuestionStatus(q);
              const isCurrent = idx === currentIndex;
              const flagged = Boolean(flaggedIds[q.id]);

              let bg = 'var(--q-border)';
              if (status === 'correct') bg = 'var(--q-success)';
              else if (status === 'wrong') bg = 'var(--q-error)';
              else if (status === 'selected') bg = 'var(--q-accent)';
              else if (isCurrent) bg = 'var(--q-ink)';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    playSfx('click', soundEnabled);
                    onNavigate(idx);
                  }}
                  title={`Question ${idx + 1}: ${status}${flagged ? ' (flagged)' : ''}`}
                  aria-label={`Question ${idx + 1} (${status})`}
                  className="flex-1 h-2 rounded-full transition-all duration-150 cursor-pointer"
                  style={{
                    backgroundColor: bg,
                    opacity: isCurrent ? 1 : status === 'unanswered' ? 0.65 : 0.9,
                    transform: isCurrent ? 'scaleY(1.35)' : 'scaleY(1)',
                  }}
                />
              );
            })}
          </div>

          {/* Desktop Inline Expandable Jump Grid */}
          {jumpOpen && (
            <div className="hidden sm:block q-surface-muted p-3.5 space-y-2.5 animate-fade-up">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  Jump to question ({answeredCount}/{total} answered)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('complete', soundEnabled);
                    setJumpOpen(false);
                    onFinish();
                  }}
                  className="font-semibold underline underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--q-accent)' }}
                >
                  Finish &amp; grade now
                </button>
              </div>
              {renderJumpGrid()}
            </div>
          )}
        </div>

        {/* MAIN QUESTION FOLIO CARD (Swipe-enabled on mobile) */}
        <main
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`q-card p-4 sm:p-7 space-y-4 sm:space-y-5 ${
            feedbackAnim?.id === question.id && feedbackAnim?.type === 'wrong'
              ? 'animate-shake'
              : ''
          }`}
        >
          {/* Card Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center flex-wrap gap-2">
              <span
                className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md tabular-nums"
                style={{
                  backgroundColor: 'var(--q-surface-muted)',
                  color: 'var(--q-ink-muted)',
                }}
              >
                Q-{String(question.number).padStart(2, '0')}
              </span>

              {isSelfCheckItem && (
                <>
                  <span
                    className="text-xs font-medium px-2.5 py-1 rounded-full"
                    style={{
                      backgroundColor: 'var(--q-warn-soft)',
                      color: 'var(--q-warn)',
                    }}
                  >
                    Self-check
                  </span>
                  {onApplyAnswerKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setKeyEditorOpen((o) => !o);
                        setKeyError('');
                      }}
                      className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                      style={{ color: 'var(--q-accent)' }}
                    >
                      + Paste key
                    </button>
                  )}
                </>
              )}

              {!isExamMode && onFixQuestionAnswer && (
                <button
                  type="button"
                  onClick={() => setQuickFixOpen((o) => !o)}
                  title="Fix auto-detected correct answer for this question"
                  className="q-btn-ghost !px-2 !py-1"
                >
                  <IconEdit size={13} />
                  <span>Fix key</span>
                </button>
              )}
            </div>

            {/* Live Grading Pill */}
            {isCorrect && (
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full animate-fade-up"
                style={{
                  backgroundColor: 'var(--q-success-soft)',
                  color: 'var(--q-success)',
                }}
              >
                <IconCheck size={13} />
                Correct • +100 XP
              </span>
            )}
            {isWrong && (
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full animate-fade-up"
                style={{
                  backgroundColor: 'var(--q-error-soft)',
                  color: 'var(--q-error)',
                }}
              >
                <IconX size={13} />
                Answer: {question.correctAnswer}
              </span>
            )}
            {!isExamMode && isSelfCheckItem && selfMark === 'correct' && (
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full animate-fade-up"
                style={{
                  backgroundColor: 'var(--q-success-soft)',
                  color: 'var(--q-success)',
                }}
              >
                <IconCheck size={13} />
                Confident • +100 XP
              </span>
            )}
            {!isExamMode && isSelfCheckItem && selfMark === 'review' && (
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full animate-fade-up"
                style={{
                  backgroundColor: 'var(--q-error-soft)',
                  color: 'var(--q-error)',
                }}
              >
                <IconFlag size={12} filled />
                Marked for review
              </span>
            )}
          </div>

          {/* Inline Quick-Fix Answer Key Bar */}
          {quickFixOpen && (
            <div className="q-surface-muted p-3 flex flex-wrap items-center justify-between gap-2 animate-fade-up text-xs">
              <span className="font-medium">
                Set correct letter for Q-{question.number}:
              </span>
              <div className="flex items-center gap-1.5">
                {question.options.map((opt) => {
                  const isCurrentKey = question.correctAnswer === opt.letter;
                  return (
                    <button
                      key={opt.letter}
                      type="button"
                      onClick={() => {
                        onFixQuestionAnswer(question.id, opt.letter);
                        setQuickFixOpen(false);
                      }}
                      className="font-mono w-9 h-9 sm:w-7 sm:h-7 rounded-lg sm:rounded-md border text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: isCurrentKey
                          ? 'var(--q-success)'
                          : 'var(--q-surface)',
                        color: isCurrentKey ? '#ffffff' : 'var(--q-ink)',
                        borderColor: isCurrentKey
                          ? 'var(--q-success)'
                          : 'var(--q-border)',
                      }}
                    >
                      {opt.letter}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inline Bulk Paste Answer Key Form */}
          {keyEditorOpen && isSelfCheckItem && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const applied = onApplyAnswerKey
                  ? onApplyAnswerKey(keyInput)
                  : 0;
                if (applied > 0) {
                  setKeyEditorOpen(false);
                  setKeyInput('');
                  setKeyError('');
                } else {
                  setKeyError('Use format like "1.B 2.A 3.C" or "B A C D"');
                }
              }}
              className="q-surface-muted p-3 flex flex-col sm:flex-row sm:items-center gap-2 animate-fade-up"
            >
              <input
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Paste key: 1.B 2.A 3.C or B A C D…"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border text-sm sm:text-xs"
                style={{
                  backgroundColor: 'var(--q-surface)',
                  borderColor: 'var(--q-border)',
                  color: 'var(--q-ink)',
                }}
              />
              <button
                type="submit"
                className="q-btn-primary w-full sm:w-auto !min-h-[38px] !py-1.5 !px-3.5 !text-xs"
              >
                Apply key
              </button>
              {keyError && (
                <span
                  className="w-full text-xs font-medium"
                  style={{ color: 'var(--q-error)' }}
                >
                  {keyError}
                </span>
              )}
            </form>
          )}

          {/* Question Stem (16px minimum on mobile for effortless reading) */}
          <h2 className="text-base sm:text-lg font-bold leading-relaxed max-w-[68ch]">
            {question.question}
          </h2>

          {/* Answer Choices (Single column on mobile with 48px+ touch target, 2 columns on desktop) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {question.options.map((opt) => {
              const isPicked = selectedLetter === opt.letter;
              const isActualCorrect =
                !isExamMode &&
                !isSelfCheckItem &&
                opt.letter === question.correctAnswer;

              let bg = 'var(--q-surface)';
              let border = 'var(--q-border)';
              let textColor = 'var(--q-ink)';
              let keyBg = 'var(--q-surface-muted)';
              let keyColor = 'var(--q-ink)';
              let opacity = 1;
              let statusIcon = null;

              if (isExamMode && isPicked) {
                bg = 'var(--q-accent-soft)';
                border = 'var(--q-accent)';
                keyBg = 'var(--q-accent)';
                keyColor = 'var(--q-accent-fg)';
              } else if (!isExamMode && !isSelfCheckItem && selectedLetter) {
                if (isActualCorrect) {
                  bg = 'var(--q-success-soft)';
                  border = 'var(--q-success)';
                  keyBg = 'var(--q-success)';
                  keyColor = '#ffffff';
                  statusIcon = (
                    <IconCheck
                      size={17}
                      className="shrink-0 mt-0.5"
                      style={{ color: 'var(--q-success)' }}
                    />
                  );
                } else if (isPicked) {
                  bg = 'var(--q-error-soft)';
                  border = 'var(--q-error)';
                  keyBg = 'var(--q-error)';
                  keyColor = '#ffffff';
                  statusIcon = (
                    <IconX
                      size={17}
                      className="shrink-0 mt-0.5"
                      style={{ color: 'var(--q-error)' }}
                    />
                  );
                } else {
                  opacity = 0.55;
                }
              } else if (!isExamMode && isSelfCheckItem && isPicked) {
                if (selfMark === 'correct') {
                  bg = 'var(--q-success-soft)';
                  border = 'var(--q-success)';
                  keyBg = 'var(--q-success)';
                  keyColor = '#ffffff';
                } else if (selfMark === 'review') {
                  bg = 'var(--q-error-soft)';
                  border = 'var(--q-error)';
                  keyBg = 'var(--q-error)';
                  keyColor = '#ffffff';
                } else {
                  bg = 'var(--q-accent-soft)';
                  border = 'var(--q-accent)';
                  keyBg = 'var(--q-accent)';
                  keyColor = 'var(--q-accent-fg)';
                }
              }

              return (
                <button
                  key={opt.letter}
                  type="button"
                  disabled={
                    !isExamMode && !isSelfCheckItem && Boolean(selectedLetter)
                  }
                  onClick={() => handleOptionClick(opt.letter)}
                  className="w-full min-h-[52px] text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all duration-150 cursor-pointer disabled:cursor-default active:scale-[0.99] disabled:active:scale-100"
                  style={{
                    backgroundColor: bg,
                    borderColor: border,
                    color: textColor,
                    opacity,
                  }}
                >
                  <span
                    className="font-mono text-xs font-semibold w-7 h-7 sm:w-6 sm:h-6 rounded-lg sm:rounded-md flex items-center justify-center shrink-0 border transition-colors"
                    style={{
                      backgroundColor: keyBg,
                      color: keyColor,
                      borderColor: border,
                    }}
                  >
                    {opt.letter}
                  </span>
                  <span className="flex-1 text-[15px] sm:text-sm leading-snug font-medium pt-0.5">
                    {opt.text}
                  </span>
                  {statusIcon}
                </button>
              );
            })}
          </div>

          {/* Full-border Explanation Callout */}
          {!isExamMode &&
            !isSelfCheckItem &&
            selectedLetter &&
            answerExplanation && (
              <div
                className="rounded-xl border p-4 space-y-1 animate-fade-up"
                style={{
                  backgroundColor: isWrong
                    ? 'var(--q-error-soft)'
                    : 'var(--q-success-soft)',
                  borderColor: isWrong
                    ? 'var(--q-error-border)'
                    : 'var(--q-success-border)',
                }}
              >
                <p
                  className="text-xs font-bold"
                  style={{
                    color: isWrong ? 'var(--q-error)' : 'var(--q-success)',
                  }}
                >
                  {isWrong
                    ? `Why [${question.correctAnswer}] is correct`
                    : 'Explanation'}
                </p>
                <p className="text-sm leading-relaxed">{answerExplanation}</p>
              </div>
            )}

          {/* Self-Check Grading Bar */}
          {!isExamMode && isSelfCheckItem && selectedLetter && (
            <div className="q-surface-muted p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fade-up">
              <span className="text-xs font-semibold">
                How confident are you with [{selectedLetter}]?
              </span>
              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelfGrade('correct')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--q-success)' }}
                >
                  <IconCheck size={13} />
                  Got it
                </button>
                <button
                  type="button"
                  onClick={() => handleSelfGrade('review')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--q-error)' }}
                >
                  <IconFlag size={12} filled />
                  Review later
                </button>
              </div>
            </div>
          )}

          {/* Card Footer: Hint + Desktop Shortcuts */}
          <div
            className="pt-3.5 border-t flex flex-wrap items-center justify-between gap-3"
            style={{ borderColor: 'var(--q-border)' }}
          >
            {!isExamMode ? (
              <button
                type="button"
                onClick={() => {
                  playSfx(isHintOpen ? 'click' : 'hint', soundEnabled);
                  onToggleHint(question.id);
                }}
                aria-expanded={isHintOpen}
                className="q-btn-secondary !min-h-[40px] sm:!min-h-[34px] !py-1.5 !px-3 !text-xs"
              >
                <PixelOwlMascot theme={theme} size={18} />
                <span>{isHintOpen ? 'Hide hint' : 'Ask hint'}</span>
              </button>
            ) : (
              <span
                className="text-xs inline-flex items-center gap-1.5"
                style={{ color: 'var(--q-ink-muted)' }}
              >
                <IconHelp size={14} />
                Hints disabled in Mock Exam mode
              </span>
            )}

            <span
              className="sm:hidden text-[11px]"
              style={{ color: 'var(--q-ink-muted)' }}
            >
              Swipe card ← → to navigate
            </span>

            <div
              className="hidden md:flex items-center gap-3 text-xs"
              style={{ color: 'var(--q-ink-muted)' }}
            >
              <span>
                <kbd className="q-keycap px-1.5 py-0.5 mr-1">A–D</kbd>Answer
              </span>
              <span>
                <kbd className="q-keycap px-1.5 py-0.5 mr-1">F</kbd>Flag
              </span>
              {!isExamMode && (
                <span>
                  <kbd className="q-keycap px-1.5 py-0.5 mr-1">H</kbd>Hint
                </span>
              )}
              <span>
                <kbd className="q-keycap px-1.5 py-0.5 mr-1">← →</kbd>Nav
              </span>
            </div>
          </div>

          {/* Hint Drawer */}
          {!isExamMode && isHintOpen && (
            <div
              className="rounded-xl border p-3.5 text-sm leading-relaxed animate-fade-up"
              style={{
                backgroundColor: 'var(--q-warn-soft)',
                borderColor: 'var(--q-warn-border)',
              }}
            >
              <span
                className="font-bold mr-1.5"
                style={{ color: 'var(--q-warn)' }}
              >
                {theme === 'xmas' ? "Santa Owl's clue:" : "Owl's clue:"}
              </span>
              <span>{question.hint}</span>
            </div>
          )}
        </main>

        {/* DESKTOP BOTTOM NAVIGATION */}
        <div className="hidden sm:flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => {
              playSfx('click', soundEnabled);
              onNavigate(currentIndex - 1);
            }}
            className="q-btn-secondary"
          >
            <IconArrowLeft size={15} />
            <span>Previous</span>
          </button>

          {currentIndex < total - 1 ? (
            <button
              type="button"
              onClick={() => {
                playSfx('click', soundEnabled);
                onNavigate(currentIndex + 1);
              }}
              className="q-btn-primary"
            >
              <span>Next question</span>
              <IconArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSfx('complete', soundEnabled);
                onFinish();
              }}
              className="q-btn-primary"
            >
              <IconCheck size={15} />
              <span>Finish &amp; grade</span>
            </button>
          )}
        </div>

        {/* Desktop Reactive Mascot */}
        <div className="fixed bottom-3 right-5 z-10 pointer-events-none hidden lg:flex flex-col items-end">
          {mascotBubble && (
            <div
              className="mb-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shadow-sm animate-fade-up"
              style={{
                backgroundColor: 'var(--q-surface)',
                borderColor: 'var(--q-border-strong)',
                color: 'var(--q-ink)',
              }}
            >
              {mascotBubble}
            </div>
          )}
          <PixelOwlMascot theme={theme} size={40} />
        </div>
      </div>

      {/* MOBILE THUMBS-FIRST STICKY BOTTOM ACTION DOCK (< 640px) */}
      <nav
        aria-label="Question navigation"
        className="fixed bottom-0 inset-x-0 z-30 sm:hidden border-t backdrop-blur-md px-3.5 pt-2.5 safe-bottom no-print"
        style={{
          backgroundColor:
            'color-mix(in srgb, var(--q-surface) 94%, transparent)',
          borderColor: 'var(--q-border)',
        }}
      >
        <div className="max-w-lg mx-auto grid grid-cols-[1fr_auto_1.25fr] items-center gap-2">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => {
              playSfx('click', soundEnabled);
              onNavigate(currentIndex - 1);
            }}
            className="q-btn-secondary !px-3"
          >
            <IconArrowLeft size={16} />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click', soundEnabled);
              setJumpOpen(true);
            }}
            className="q-btn-secondary !px-3 font-mono text-xs tabular-nums"
            aria-label="Open question map"
          >
            <IconGrid size={14} />
            <span>
              {currentIndex + 1}/{total}
            </span>
          </button>

          {currentIndex < total - 1 ? (
            <button
              type="button"
              onClick={() => {
                playSfx('click', soundEnabled);
                onNavigate(currentIndex + 1);
              }}
              className="q-btn-primary !px-3"
            >
              <span>Next</span>
              <IconArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSfx('complete', soundEnabled);
                onFinish();
              }}
              className="q-btn-primary !px-3"
            >
              <IconCheck size={16} />
              <span>Finish</span>
            </button>
          )}
        </div>
      </nav>

      {/* MOBILE JUMP BOTTOM SHEET (< 640px) */}
      {jumpOpen && (
        <div
          className="fixed inset-0 z-50 sm:hidden flex items-end justify-center no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Jump to question"
        >
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setJumpOpen(false)}
          />
          <div
            className="relative w-full max-w-lg rounded-t-2xl border-t p-5 safe-bottom space-y-4 shadow-2xl animate-sheet-up"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">Question Map</h2>
                <p
                  className="text-xs"
                  style={{ color: 'var(--q-ink-muted)' }}
                >
                  {answeredCount} of {total} answered
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJumpOpen(false)}
                aria-label="Close question map"
                className="w-9 h-9 rounded-xl border inline-flex items-center justify-center cursor-pointer"
                style={{ borderColor: 'var(--q-border)' }}
              >
                <IconX size={16} />
              </button>
            </div>

            {renderJumpGrid()}

            <button
              type="button"
              onClick={() => {
                playSfx('complete', soundEnabled);
                setJumpOpen(false);
                onFinish();
              }}
              className="q-btn-primary w-full"
            >
              <IconCheck size={16} />
              <span>Finish &amp; grade session</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
