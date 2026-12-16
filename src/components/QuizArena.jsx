import React, { useCallback, useEffect, useRef, useState } from 'react';
import { buildAnswerExplanation } from '../utils/pdfParser';
import { playSfx } from '../utils/soundEffects';

export default function QuizArena({
  deckTitle,
  questions,
  currentIndex,
  selectedAnswers,
  selfCheckMarks,
  revealedHints,
  soundEnabled,
  onToggleSound,
  bgmEnabled,
  onToggleBgm,
  onSelectAnswer,
  onSelfCheckMark,
  onApplyAnswerKey,
  onToggleHint,
  onNavigate,
  onFinish,
  onReset,
}) {
  const [feedbackAnim, setFeedbackAnim] = useState(null);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [keyEditorOpen, setKeyEditorOpen] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');
  const jumpRef = useRef(null);

  const question = questions[currentIndex];
  const total = questions.length;
  const selectedLetter = selectedAnswers[question.id] || null;
  const selfMark = selfCheckMarks[question.id] || null;
  const isHintOpen = Boolean(revealedHints[question.id]);
  const isSelfCheckItem = !question.correctAnswer;

  // Compute live Correct count, Wrong count, Answered count, and Streak
  let correctCount = 0;
  let wrongCount = 0;
  let answeredCount = 0;
  let streak = 0;

  const getQuestionStatus = (q) => {
    const picked = selectedAnswers[q.id];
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
    }
  }
  const xp = correctCount * 100;

  useEffect(() => {
    setFeedbackAnim(null);
    setJumpOpen(false);
    setConfirmQuit(false);
  }, [currentIndex]);

  useEffect(() => {
    if (!jumpOpen) return;
    const handleClickOutside = (e) => {
      if (jumpRef.current && !jumpRef.current.contains(e.target)) {
        setJumpOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [jumpOpen]);

  const handleOptionClick = useCallback(
    (letter) => {
      if (!isSelfCheckItem && selectedLetter) {
        return;
      }

      onSelectAnswer(question.id, letter);

      if (isSelfCheckItem) {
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
    [isSelfCheckItem, selectedLetter, onSelectAnswer, question, soundEnabled]
  );

  // Arcade keyboard shortcuts: A-D / 1-4 to pick, H for hint, Left/Right to navigate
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
      if (key === 'H') {
        playSfx(isHintOpen ? 'click' : 'hint', soundEnabled);
        onToggleHint(question.id);
        return;
      }
      if (e.key === 'Escape') {
        setJumpOpen(false);
        setConfirmQuit(false);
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
    soundEnabled,
    onNavigate,
    onToggleHint,
    handleOptionClick,
  ]);

  const handleSelfGrade = (status) => {
    onSelfCheckMark(question.id, status);
    setFeedbackAnim({
      id: question.id,
      type: status === 'correct' ? 'correct' : 'wrong',
    });
    playSfx(status === 'correct' ? 'correct' : 'wrong', soundEnabled);
  };

  const handleHintToggle = () => {
    playSfx(isHintOpen ? 'click' : 'hint', soundEnabled);
    onToggleHint(question.id);
  };

  const isCorrect =
    !isSelfCheckItem &&
    selectedLetter &&
    selectedLetter === question.correctAnswer;
  const isWrong =
    !isSelfCheckItem &&
    selectedLetter &&
    selectedLetter !== question.correctAnswer;

  const answerExplanation =
    !isSelfCheckItem && selectedLetter
      ? buildAnswerExplanation(question, selectedLetter)
      : '';

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-5 py-2.5 flex flex-col gap-2.5">
      {/* COMPACT TOP HUD */}
      <header className="pixel-panel-dark px-3 py-2 border-t-4 border-t-[#e43b44]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-pixel text-[10px] sm:text-xs text-[#ffcd75] shrink-0">
              ❄ STAGE {currentIndex + 1}/{total}
            </span>
            <span
              className="hidden sm:inline font-retro text-xs text-[#f4f1de]/75 truncate max-w-[140px]"
              title={deckTitle}
            >
              • {deckTitle}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-1.5">
            {/* Explicit Correct & Wrong Counters */}
            <div
              title="Correct answers"
              className="border-2 border-black bg-[#11121e] px-2 py-1 font-pixel text-[9px] text-[#38b764]"
            >
              ✓ {correctCount}
            </div>
            <div
              title="Wrong answers"
              className="border-2 border-black bg-[#11121e] px-2 py-1 font-pixel text-[9px] text-[#e43b44]"
            >
              ✖ {wrongCount}
            </div>
            <div className="border-2 border-black bg-[#11121e] px-2 py-1 font-pixel text-[9px] text-[#ffcd75]">
              {xp} XP
            </div>
            {streak >= 2 && (
              <div className="border-2 border-black bg-[#e43b44] px-2 py-1 font-pixel text-[9px] text-[#ffcd75] animate-pop-in">
                ★x{streak}
              </div>
            )}

            <button
              type="button"
              onClick={onToggleBgm}
              title="Toggle 8-bit Christmas BGM"
              className={`pixel-btn px-2 py-1 !text-[9px] ${
                bgmEnabled
                  ? 'bg-[#38b764] hover:bg-[#42cb71] text-white'
                  : 'bg-[#2b335a] hover:bg-[#3a4578] text-[#f4f1de]'
              }`}
            >
              {bgmEnabled ? '♫ BGM' : '♫ OFF'}
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title="Toggle SFX"
              className="pixel-btn px-2 py-1 bg-[#3b4678] hover:bg-[#4b5896] text-[#f4f1de] !text-[9px]"
            >
              {soundEnabled ? '♪ ON' : '♪ OFF'}
            </button>

            {!confirmQuit ? (
              <button
                type="button"
                onClick={() => {
                  playSfx('click', soundEnabled);
                  setConfirmQuit(true);
                }}
                className="pixel-btn px-2.5 py-1 bg-[#e43b44] hover:bg-[#f04f58] text-white !text-[9px]"
              >
                QUIT
              </button>
            ) : (
              <div className="inline-flex items-center gap-1 animate-pop-in">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click', soundEnabled);
                    onReset();
                  }}
                  className="pixel-btn px-2 py-1 bg-[#e43b44] text-white !text-[8px]"
                >
                  YES
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click', soundEnabled);
                    setConfirmQuit(false);
                  }}
                  className="pixel-btn px-2 py-1 bg-[#3b4678] text-white !text-[8px]"
                >
                  NO
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Per-Question Segmented Progress Bar (Green = Correct, Red = Wrong, Gold = Current) */}
        <div
          className={`mt-2 w-full h-3.5 border-2 border-black bg-[#11121e] p-[2px] flex ${
            total > 40 ? 'gap-0' : 'gap-[2px]'
          }`}
          role="group"
          aria-label="Quiz progress bar"
        >
          {questions.map((q, idx) => {
            const status = getQuestionStatus(q);
            const isCurrent = idx === currentIndex;
            let segColor = 'bg-[#252b4a] hover:bg-[#36406e]';
            if (status === 'correct') segColor = 'bg-[#38b764]';
            else if (status === 'wrong') segColor = 'bg-[#e43b44]';
            else if (isCurrent) segColor = 'bg-[#ffcd75]';
            else if (status === 'selected') segColor = 'bg-[#ffcd75]/75';

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  playSfx('click', soundEnabled);
                  onNavigate(idx);
                }}
                title={`Stage ${idx + 1}: ${status}`}
                aria-label={`Stage ${idx + 1} (${status})`}
                data-status={status}
                className={`flex-1 h-full transition-colors cursor-pointer ${segColor} ${
                  isCurrent ? 'ring-1 ring-white z-10' : ''
                }`}
              />
            );
          })}
        </div>
      </header>

      {/* COMPACT QUESTION CARD */}
      <main
        className={`pixel-card overflow-hidden ${
          feedbackAnim?.id === question.id && feedbackAnim?.type === 'wrong'
            ? 'animate-shake'
            : ''
        }`}
      >
        <div className="h-2 w-full candy-cane-bar border-b-4 border-black" />
        <div className="p-4 sm:p-5">
          {/* Header Status Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b-2 border-black/15">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="pixel-badge bg-[#1a1c2c] text-[#ffcd75] !text-[9px]">
                Q#{question.number}
              </span>
              {isSelfCheckItem && (
                <>
                  <span className="pixel-badge bg-[#ffcd75] text-[#1a1c2c] !text-[9px]">
                    NO KEY IN PDF
                  </span>
                  {onApplyAnswerKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setKeyEditorOpen((o) => !o);
                        setKeyError('');
                      }}
                      className="pixel-btn px-2 py-0.5 bg-[#38b764] text-white !text-[8px]"
                    >
                      + PASTE ANSWER KEY
                    </button>
                  )}
                </>
              )}
            </div>

            {isCorrect && (
              <span className="pixel-badge bg-[#38b764] text-white !text-[9px] animate-flash-green">
                ✓ CORRECT! +100 XP
              </span>
            )}
            {isWrong && (
              <span className="pixel-badge bg-[#e43b44] text-white !text-[9px] animate-pop-in">
                ✖ WRONG! ANSWER: {question.correctAnswer}
              </span>
            )}
            {isSelfCheckItem && selfMark === 'correct' && (
              <span className="pixel-badge bg-[#38b764] text-white !text-[9px] animate-flash-green">
                ✓ CONFIDENT! +100 XP
              </span>
            )}
            {isSelfCheckItem && selfMark === 'review' && (
              <span className="pixel-badge bg-[#e43b44] text-white !text-[9px] animate-pop-in">
                ⚑ FLAGGED FOR REVIEW
              </span>
            )}
          </div>

          {/* Inline Paste Answer Key Box */}
          {keyEditorOpen && isSelfCheckItem && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const applied = onApplyAnswerKey ? onApplyAnswerKey(keyInput) : 0;
                if (applied > 0) {
                  setKeyEditorOpen(false);
                  setKeyInput('');
                  setKeyError('');
                } else {
                  setKeyError('Format: "1.B 2.A 3.C" or "B A C D"');
                }
              }}
              className="mb-3 p-2.5 border-2 border-black bg-[#e9e4c9] flex flex-wrap items-center gap-2 animate-pop-in"
            >
              <input
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Paste key: 1.B 2.A 3.C or B A C D..."
                className="flex-1 min-w-[180px] px-2 py-1 border-2 border-black bg-white font-retro text-xs text-[#1a1c2c]"
              />
              <button
                type="submit"
                className="pixel-btn px-2.5 py-1 bg-[#38b764] text-white !text-[9px]"
              >
                APPLY KEY
              </button>
              {keyError && (
                <span className="w-full font-retro text-[11px] text-[#e43b44] font-bold">
                  {keyError}
                </span>
              )}
            </form>
          )}

          {/* Question Stem */}
          <h2 className="font-retro font-bold text-sm sm:text-base leading-relaxed text-[#1a1c2c] mb-3.5">
            {question.question}
          </h2>

          {/* Compact 2-Column Answer Choices Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {question.options.map((opt) => {
              const isPicked = selectedLetter === opt.letter;
              const isActualCorrect =
                !isSelfCheckItem && opt.letter === question.correctAnswer;

              let btnStyle =
                'bg-[#fffdf5] hover:bg-[#ffcd75]/45 text-[#1a1c2c] border-black';
              let badgeStyle = 'bg-[#1a1c2c] text-[#ffcd75]';
              let statusIcon = null;

              if (!isSelfCheckItem && selectedLetter) {
                if (isActualCorrect) {
                  btnStyle =
                    'bg-[#38b764] text-white border-black ' +
                    (isPicked ? 'animate-flash-green' : '');
                  badgeStyle = 'bg-[#1a1c2c] text-[#38b764]';
                  statusIcon = '✓';
                } else if (isPicked) {
                  btnStyle = 'bg-[#e43b44] text-white border-black';
                  badgeStyle = 'bg-[#1a1c2c] text-[#e43b44]';
                  statusIcon = '✖';
                } else {
                  btnStyle =
                    'bg-[#e9e4c9]/60 text-[#1a1c2c]/55 border-black/50 shadow-[2px_2px_0px_#000]';
                  badgeStyle = 'bg-[#1a1c2c]/60 text-[#f4f1de]';
                }
              } else if (isSelfCheckItem && isPicked) {
                if (selfMark === 'correct') {
                  btnStyle = 'bg-[#38b764] text-white border-black';
                  badgeStyle = 'bg-[#1a1c2c] text-[#38b764]';
                  statusIcon = '✓';
                } else if (selfMark === 'review') {
                  btnStyle = 'bg-[#e43b44] text-white border-black';
                  badgeStyle = 'bg-[#1a1c2c] text-[#e43b44]';
                  statusIcon = '⚑';
                } else {
                  btnStyle = 'bg-[#ffcd75] text-[#1a1c2c] border-black';
                  badgeStyle = 'bg-[#1a1c2c] text-[#ffcd75]';
                  statusIcon = '★';
                }
              }

              return (
                <button
                  key={opt.letter}
                  type="button"
                  disabled={!isSelfCheckItem && Boolean(selectedLetter)}
                  onClick={() => handleOptionClick(opt.letter)}
                  className={`w-full text-left flex items-start gap-2.5 p-2.5 sm:p-3 border-4 shadow-[3px_3px_0px_#000] transition-transform duration-75 cursor-pointer active:translate-y-0.5 active:shadow-[1px_1px_0px_#000] disabled:cursor-default disabled:active:translate-y-0 ${btnStyle}`}
                >
                  <span
                    className={`shrink-0 px-1.5 py-0.5 border-2 border-black font-pixel text-[10px] ${badgeStyle}`}
                  >
                    [{opt.letter}]
                  </span>
                  <span className="flex-1 font-retro text-xs sm:text-sm leading-snug font-medium">
                    {opt.text}
                  </span>
                  {statusIcon && (
                    <span className="shrink-0 font-pixel text-xs">
                      {statusIcon}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Wrong / Correct Answer Explanation Box */}
          {!isSelfCheckItem && selectedLetter && answerExplanation && (
            <div
              className={`mt-3 p-2.5 border-4 border-black shadow-[3px_3px_0px_#000] animate-pop-in ${
                isWrong
                  ? 'bg-[#2b141b] text-[#f4f1de] border-l-8 border-l-[#e43b44]'
                  : 'bg-[#132a1e] text-[#f4f1de] border-l-8 border-l-[#38b764]'
              }`}
            >
              <p
                className={`font-pixel text-[9px] mb-1 ${
                  isWrong ? 'text-[#ffcd75]' : 'text-[#38b764]'
                }`}
              >
                {isWrong
                  ? `» WHY [${question.correctAnswer}] IS CORRECT:`
                  : '» EXPLANATION:'}
              </p>
              <p className="font-retro text-xs leading-relaxed">
                {answerExplanation}
              </p>
            </div>
          )}

          {/* Self-Check Grading Bar (only if PDF had zero answer key) */}
          {isSelfCheckItem && selectedLetter && (
            <div className="mt-3 p-2.5 border-2 border-black bg-[#e9e4c9] flex flex-wrap items-center justify-between gap-2 animate-pop-in">
              <span className="font-pixel text-[9px] text-[#1a1c2c]">
                CHECK [{selectedLetter}]:
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleSelfGrade('correct')}
                  className="pixel-btn px-2.5 py-1.5 bg-[#38b764] hover:bg-[#42cb71] text-white !text-[9px]"
                >
                  ✓ GOT IT (+100 XP)
                </button>
                <button
                  type="button"
                  onClick={() => handleSelfGrade('review')}
                  className="pixel-btn px-2.5 py-1.5 bg-[#e43b44] hover:bg-[#f04f58] text-white !text-[9px]"
                >
                  ✖ REVIEW LATER
                </button>
              </div>
            </div>
          )}

          {/* Hint Button Row */}
          <div className="mt-3 pt-2.5 border-t-2 border-black/15 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleHintToggle}
              aria-expanded={isHintOpen}
              className="pixel-btn px-3 py-1.5 bg-[#ffcd75] hover:bg-[#ffd98f] text-[#1a1c2c] !text-[10px]"
            >
              {isHintOpen ? '[ - HIDE HINT ]' : '[ ? HINT ]'}
            </button>

            <span className="hidden sm:inline font-retro text-[11px] text-[#1a1c2c]/55">
              Keys: A–D answer • H hint • ← → nav
            </span>
          </div>

          {isHintOpen && (
            <div className="mt-2.5 border-4 border-black bg-[#1a1c2c] text-[#f4f1de] p-2.5 shadow-[3px_3px_0px_#000] animate-pop-in">
              <p className="font-pixel text-[9px] text-[#ffcd75] mb-1">
                » SANTA&apos;S CLUE:
              </p>
              <p className="font-retro text-xs leading-relaxed">
                {question.hint}
              </p>
            </div>
          )}
        </div>
      </main>

      {/* COMPACT BOTTOM NAVIGATION + SHORTCUT JUMP MENU */}
      <footer className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => {
            playSfx('click', soundEnabled);
            onNavigate(currentIndex - 1);
          }}
          className="pixel-btn px-3 sm:px-4 py-2 bg-[#f4f1de] hover:bg-[#ffcd75] text-[#1a1c2c] !text-[10px] sm:!text-xs"
        >
          [ &lt; PREV ]
        </button>

        {/* Single Compact Jump Shortcut Popover */}
        <div className="relative" ref={jumpRef}>
          <button
            type="button"
            onClick={() => {
              playSfx('click', soundEnabled);
              setJumpOpen((o) => !o);
            }}
            className="pixel-btn px-3 py-2 bg-[#232742] hover:bg-[#313a63] text-[#ffcd75] !text-[10px]"
            aria-expanded={jumpOpen}
          >
            <span>
              JUMP {currentIndex + 1}/{total}
            </span>
            <span>{jumpOpen ? '▲' : '▼'}</span>
          </button>

          {jumpOpen && (
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 w-64 border-4 border-black bg-[#1a1c2c] p-2.5 shadow-[4px_4px_0px_#000] animate-pop-in">
              <p className="font-pixel text-[8px] text-[#ffcd75] mb-2 text-center">
                SELECT STAGE ({answeredCount}/{total} DONE)
              </p>
              <div className="grid grid-cols-5 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                {questions.map((q, idx) => {
                  const status = getQuestionStatus(q);
                  let dotColor = 'bg-[#2b335a] text-[#f4f1de]';
                  if (status === 'correct') dotColor = 'bg-[#38b764] text-white';
                  else if (status === 'wrong')
                    dotColor = 'bg-[#e43b44] text-white';
                  else if (status === 'selected')
                    dotColor = 'bg-[#ffcd75] text-[#1a1c2c]';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        playSfx('click', soundEnabled);
                        onNavigate(idx);
                        setJumpOpen(false);
                      }}
                      className={`h-7 border-2 border-black font-pixel text-[9px] cursor-pointer ${dotColor} ${
                        idx === currentIndex ? 'ring-2 ring-[#ffcd75]' : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between font-retro text-[10px] text-[#f4f1de]/80">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 bg-[#38b764] border border-black inline-block" />
                  OK ({correctCount})
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 bg-[#e43b44] border border-black inline-block" />
                  Wrong ({wrongCount})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('complete', soundEnabled);
                    setJumpOpen(false);
                    onFinish();
                  }}
                  className="font-pixel text-[8px] text-[#ffcd75] hover:underline cursor-pointer"
                >
                  FINISH ▶
                </button>
              </div>
            </div>
          )}
        </div>

        {currentIndex < total - 1 ? (
          <button
            type="button"
            onClick={() => {
              playSfx('click', soundEnabled);
              onNavigate(currentIndex + 1);
            }}
            className="pixel-btn px-3 sm:px-4 py-2 bg-[#ffcd75] hover:bg-[#ffd98f] text-[#1a1c2c] !text-[10px] sm:!text-xs"
          >
            [ NEXT &gt; ]
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              playSfx('complete', soundEnabled);
              onFinish();
            }}
            className="pixel-btn px-3 sm:px-4 py-2 bg-[#38b764] hover:bg-[#42cb71] text-white !text-[10px] sm:!text-xs"
          >
            [ ★ FINISH ]
          </button>
        )}
      </footer>
    </div>
  );
}
