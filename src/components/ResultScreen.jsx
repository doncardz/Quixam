import React from 'react';
import { buildAnswerExplanation } from '../utils/pdfParser';

function getRank(accuracy) {
  if (accuracy >= 95) return { grade: 'S', label: 'SANTA SCHOLAR', color: '#ffcd75' };
  if (accuracy >= 80) return { grade: 'A', label: 'EXAM CHAMPION', color: '#38b764' };
  if (accuracy >= 65) return { grade: 'B', label: 'SOLID ADVENTURER', color: '#73eff7' };
  if (accuracy >= 50) return { grade: 'C', label: 'TRAINING REQUIRED', color: '#ef7d57' };
  return { grade: 'D', label: 'KEEP GRINDING!', color: '#e43b44' };
}

export default function ResultScreen({
  deckTitle,
  questions,
  selectedAnswers,
  selfCheckMarks,
  bgmEnabled,
  onToggleBgm,
  onRetryMissed,
  onShuffleReplayAll,
  onPlayAgainNewPdf,
}) {
  const total = questions.length;
  let correctCount = 0;
  let wrongCount = 0;
  const missedQuestions = [];

  for (const q of questions) {
    const picked = selectedAnswers[q.id] || null;
    const isSelfCheck = !q.correctAnswer;

    if (isSelfCheck) {
      if (selfCheckMarks[q.id] === 'correct') {
        correctCount += 1;
      } else {
        wrongCount += 1;
        missedQuestions.push({
          ...q,
          userAnswer: picked,
          reason:
            selfCheckMarks[q.id] === 'review'
              ? 'Flagged for Review'
              : 'Unanswered',
        });
      }
    } else if (picked === q.correctAnswer) {
      correctCount += 1;
    } else {
      wrongCount += 1;
      missedQuestions.push({
        ...q,
        userAnswer: picked,
        reason: picked ? 'Incorrect' : 'Unanswered',
      });
    }
  }

  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const totalXp = correctCount * 100;
  const rank = getRank(accuracy);

  const getOptionText = (q, letter) => {
    if (!letter) return 'No answer selected';
    const found = q.options.find((o) => o.letter === letter);
    return found ? `[${letter}] ${found.text}` : `[${letter}]`;
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-5 py-2.5 flex flex-col gap-3">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <span className="pixel-badge bg-[#38b764] text-white !text-[9px]">
          ❄ STAGE CLEAR
        </span>
        <button
          type="button"
          onClick={onToggleBgm}
          className={`pixel-btn px-2.5 py-1.5 !text-[9px] ${
            bgmEnabled
              ? 'bg-[#38b764] hover:bg-[#42cb71] text-white'
              : 'bg-[#232742] hover:bg-[#313a63] text-[#f4f1de]'
          }`}
        >
          {bgmEnabled ? '♫ XMAS BGM: ON' : '♫ XMAS BGM: OFF'}
        </button>
      </div>

      <div className="text-center select-none">
        <h1
          className="font-pixel text-xl sm:text-3xl text-[#ffcd75]"
          style={{
            textShadow:
              '3px 3px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000',
          }}
        >
          QUEST COMPLETE!
        </h1>
        <p className="mt-1 font-retro text-xs text-[#f4f1de]/90 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
          {deckTitle}
        </p>
      </div>

      {/* Compact Score Summary Card with Candy-Cane Top Trim */}
      <section className="pixel-card overflow-hidden">
        <div className="h-2.5 w-full candy-cane-bar border-b-4 border-black" />
        <div className="p-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="shrink-0 w-20 h-20 border-4 border-black bg-[#1a1c2c] flex flex-col items-center justify-center shadow-[3px_3px_0px_#000]">
              <span className="font-pixel text-[8px] text-[#f4f1de]/75">
                RANK
              </span>
              <span
                className="font-pixel text-3xl"
                style={{ color: rank.color }}
              >
                {rank.grade}
              </span>
            </div>

            <div className="flex-1 w-full">
              <p className="font-pixel text-[10px] text-[#1a1c2c] mb-2 text-center sm:text-left">
                ★ {rank.label} ★
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="border-2 border-black bg-[#e9e4c9] p-2 text-center">
                  <span className="block font-pixel text-[8px] text-[#1a1c2c]/70">
                    CORRECT
                  </span>
                  <span className="font-pixel text-xs sm:text-sm text-[#38b764]">
                    ✓ {correctCount}
                  </span>
                </div>
                <div className="border-2 border-black bg-[#e9e4c9] p-2 text-center">
                  <span className="block font-pixel text-[8px] text-[#1a1c2c]/70">
                    WRONG
                  </span>
                  <span className="font-pixel text-xs sm:text-sm text-[#e43b44]">
                    ✖ {wrongCount}
                  </span>
                </div>
                <div className="border-2 border-black bg-[#e9e4c9] p-2 text-center">
                  <span className="block font-pixel text-[8px] text-[#1a1c2c]/70">
                    ACCURACY
                  </span>
                  <span className="font-pixel text-xs sm:text-sm text-[#1a1c2c]">
                    {accuracy}%
                  </span>
                </div>
                <div className="border-2 border-black bg-[#e9e4c9] p-2 text-center">
                  <span className="block font-pixel text-[8px] text-[#1a1c2c]/70">
                    TOTAL XP
                  </span>
                  <span className="font-pixel text-xs sm:text-sm text-[#ef7d57]">
                    {totalXp}
                  </span>
                </div>
              </div>

              {/* Segmented Green/Red Result Bar */}
              <div className="mt-2.5 w-full h-3 border-2 border-black bg-[#1a1c2c] flex">
                {correctCount > 0 && (
                  <div
                    className="h-full bg-[#38b764]"
                    style={{ width: `${(correctCount / total) * 100}%` }}
                  />
                )}
                {wrongCount > 0 && (
                  <div
                    className="h-full bg-[#e43b44]"
                    style={{ width: `${(wrongCount / total) * 100}%` }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="mt-3.5 pt-3 border-t-2 border-black/15 flex flex-wrap items-center justify-center gap-2">
            {missedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => onRetryMissed(missedQuestions)}
                className="pixel-btn px-3.5 py-2 bg-[#ffcd75] hover:bg-[#ffd98f] text-[#1a1c2c] !text-[9px] sm:!text-[10px]"
              >
                ↻ RETRY MISSED ({missedQuestions.length})
              </button>
            )}
            {onShuffleReplayAll && (
              <button
                type="button"
                onClick={onShuffleReplayAll}
                className="pixel-btn px-3.5 py-2 bg-[#3b4678] hover:bg-[#4b5896] text-white !text-[9px] sm:!text-[10px]"
              >
                ⇄ SHUFFLE &amp; REPLAY
              </button>
            )}
            <button
              type="button"
              onClick={onPlayAgainNewPdf}
              className="pixel-btn px-3.5 py-2 bg-[#38b764] hover:bg-[#42cb71] text-white !text-[9px] sm:!text-[10px]"
            >
              ▶ UPLOAD NEW PDF
            </button>
          </div>
        </div>
      </section>

      {/* Compact Scrollable Missed Questions Review Log */}
      <section className="pixel-panel-dark p-3.5">
        <h2 className="font-pixel text-[10px] text-[#ffcd75] mb-2">
          REVIEW LOG ({missedQuestions.length} MISSED)
        </h2>

        {missedQuestions.length === 0 ? (
          <div className="border-2 border-black bg-[#38b764] text-white p-3 text-center">
            <p className="font-pixel text-[10px]">
              ★ FLAWLESS VICTORY! ZERO MISSED! ★
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
            {missedQuestions.map((item) => (
              <article
                key={item.id}
                className="border-2 border-black bg-[#f4f1de] text-[#1a1c2c] p-2.5"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="pixel-badge bg-[#1a1c2c] text-[#ffcd75] !text-[8px] !py-0.5">
                    Q#{item.number}
                  </span>
                  <span className="pixel-badge bg-[#e43b44] text-white !text-[8px] !py-0.5">
                    {item.reason}
                  </span>
                </div>
                <p className="font-retro font-bold text-xs leading-snug mb-1">
                  {item.question}
                </p>
                <div className="font-retro text-[11px] space-y-0.5">
                  <p className="text-[#9e2835]">
                    <strong>You:</strong> {getOptionText(item, item.userAnswer)}
                  </p>
                  {item.correctAnswer && (
                    <p className="text-[#1f7a41] font-bold">
                      <strong>Correct:</strong>{' '}
                      {getOptionText(item, item.correctAnswer)}
                    </p>
                  )}
                  <p className="pt-1 text-[#1a1c2c]/85">
                    <strong>Why:</strong>{' '}
                    {buildAnswerExplanation(item, item.userAnswer)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
