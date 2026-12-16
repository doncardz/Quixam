import React, { useCallback, useEffect, useState } from 'react';
import LivePixelBackground from './components/LivePixelBackground.jsx';
import PdfUploader from './components/PdfUploader.jsx';
import QuizArena from './components/QuizArena.jsx';
import ResultScreen from './components/ResultScreen.jsx';
import { SAMPLE_DECK } from './data/sampleDeck.js';
import { applyAnswerKeyText, shuffleQuestions } from './utils/pdfParser.js';
import { clearSession, loadSession, saveSession } from './utils/storage.js';
import {
  playSfx,
  startXmasBgm,
  stopXmasBgm,
} from './utils/soundEffects.js';

const EMPTY_SESSION = {
  screen: 'upload', // 'upload' | 'quiz' | 'result'
  deckTitle: '',
  questions: [],
  hasAnswerKey: true,
  selfCheckMode: false,
  currentIndex: 0,
  selectedAnswers: {},
  selfCheckMarks: {},
  revealedHints: {},
};

export default function App() {
  const [session, setSession] = useState(() => {
    const saved = loadSession();
    return saved ? { ...EMPTY_SESSION, ...saved } : EMPTY_SESSION;
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bgmEnabled, setBgmEnabled] = useState(false);

  // Sync active quiz/result session to localStorage
  useEffect(() => {
    if (session.screen === 'upload' || session.questions.length === 0) {
      clearSession();
    } else {
      saveSession(session);
    }
  }, [session]);

  // Clean up Christmas BGM on unmount
  useEffect(() => {
    return () => stopXmasBgm();
  }, []);

  const handleToggleBgm = useCallback(() => {
    setBgmEnabled((prev) => {
      const next = !prev;
      if (next) {
        startXmasBgm();
      } else {
        stopXmasBgm();
      }
      return next;
    });
  }, []);

  const handleDeckLoaded = useCallback(
    ({ title, questions, hasAnswerKey, selfCheckMode }) => {
      playSfx('complete', soundEnabled);
      const randomized = shuffleQuestions(questions);
      setSession({
        screen: 'quiz',
        deckTitle: title,
        questions: randomized,
        hasAnswerKey,
        selfCheckMode,
        currentIndex: 0,
        selectedAnswers: {},
        selfCheckMarks: {},
        revealedHints: {},
      });
    },
    [soundEnabled]
  );

  const handleLoadSample = useCallback(() => {
    handleDeckLoaded({
      title: SAMPLE_DECK.title,
      questions: SAMPLE_DECK.questions,
      hasAnswerKey: SAMPLE_DECK.hasAnswerKey,
      selfCheckMode: false,
    });
  }, [handleDeckLoaded]);

  const handleApplyAnswerKey = useCallback(
    (rawKeyText) => {
      let appliedCount = 0;
      setSession((prev) => {
        const { questions, applied } = applyAnswerKeyText(
          prev.questions,
          rawKeyText
        );
        appliedCount = applied;
        if (applied === 0) return prev;
        return {
          ...prev,
          questions,
          hasAnswerKey: true,
          selfCheckMode: false,
          selectedAnswers: {},
          selfCheckMarks: {},
        };
      });
      if (appliedCount > 0) {
        playSfx('complete', soundEnabled);
      }
      return appliedCount;
    },
    [soundEnabled]
  );

  const handleSelectAnswer = useCallback((questionId, letter) => {
    setSession((prev) => ({
      ...prev,
      selectedAnswers: {
        ...prev.selectedAnswers,
        [questionId]: letter,
      },
    }));
  }, []);

  const handleSelfCheckMark = useCallback((questionId, status) => {
    setSession((prev) => ({
      ...prev,
      selfCheckMarks: {
        ...prev.selfCheckMarks,
        [questionId]: status,
      },
    }));
  }, []);

  const handleToggleHint = useCallback((questionId) => {
    setSession((prev) => ({
      ...prev,
      revealedHints: {
        ...prev.revealedHints,
        [questionId]: !prev.revealedHints[questionId],
      },
    }));
  }, []);

  const handleNavigate = useCallback((nextIndex) => {
    setSession((prev) => {
      const clamped = Math.max(
        0,
        Math.min(prev.questions.length - 1, nextIndex)
      );
      return { ...prev, currentIndex: clamped };
    });
  }, []);

  const handleFinish = useCallback(() => {
    setSession((prev) => ({ ...prev, screen: 'result' }));
  }, []);

  const handleRetryMissed = useCallback(
    (missedQuestions) => {
      playSfx('click', soundEnabled);
      const randomizedMissed = shuffleQuestions(
        missedQuestions.map((q) => ({
          id: q.id,
          number: q.number,
          originalNumber: q.originalNumber ?? q.number,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          hint: q.hint,
          explanation: q.explanation,
        }))
      );
      setSession((prev) => ({
        ...prev,
        screen: 'quiz',
        deckTitle: prev.deckTitle.includes('(Missed Review)')
          ? prev.deckTitle
          : `${prev.deckTitle} (Missed Review)`,
        questions: randomizedMissed,
        currentIndex: 0,
        selectedAnswers: {},
        selfCheckMarks: {},
        revealedHints: {},
      }));
    },
    [soundEnabled]
  );

  const handleShuffleReplayAll = useCallback(() => {
    playSfx('complete', soundEnabled);
    setSession((prev) => ({
      ...prev,
      screen: 'quiz',
      questions: shuffleQuestions(prev.questions),
      currentIndex: 0,
      selectedAnswers: {},
      selfCheckMarks: {},
      revealedHints: {},
    }));
  }, [soundEnabled]);

  const handleReset = useCallback(() => {
    clearSession();
    setSession(EMPTY_SESSION);
  }, []);

  return (
    <div className="min-h-screen relative flex flex-col justify-between">
      <LivePixelBackground />

      <div className="relative z-10 flex-1 flex flex-col justify-center w-full">
        {session.screen === 'upload' && (
          <PdfUploader
            onDeckLoaded={handleDeckLoaded}
            onLoadSample={handleLoadSample}
            bgmEnabled={bgmEnabled}
            onToggleBgm={handleToggleBgm}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((s) => !s)}
          />
        )}

        {session.screen === 'quiz' && session.questions.length > 0 && (
          <QuizArena
            deckTitle={session.deckTitle}
            questions={session.questions}
            currentIndex={session.currentIndex}
            selectedAnswers={session.selectedAnswers}
            selfCheckMarks={session.selfCheckMarks}
            selfCheckMode={session.selfCheckMode}
            revealedHints={session.revealedHints}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((s) => !s)}
            bgmEnabled={bgmEnabled}
            onToggleBgm={handleToggleBgm}
            onSelectAnswer={handleSelectAnswer}
            onSelfCheckMark={handleSelfCheckMark}
            onApplyAnswerKey={handleApplyAnswerKey}
            onToggleHint={handleToggleHint}
            onNavigate={handleNavigate}
            onFinish={handleFinish}
            onReset={handleReset}
          />
        )}

        {session.screen === 'result' && session.questions.length > 0 && (
          <ResultScreen
            deckTitle={session.deckTitle}
            questions={session.questions}
            selectedAnswers={session.selectedAnswers}
            selfCheckMarks={session.selfCheckMarks}
            selfCheckMode={session.selfCheckMode}
            bgmEnabled={bgmEnabled}
            onToggleBgm={handleToggleBgm}
            onRetryMissed={handleRetryMissed}
            onShuffleReplayAll={handleShuffleReplayAll}
            onPlayAgainNewPdf={handleReset}
          />
        )}
      </div>

      <footer className="relative z-10 py-1.5 text-center font-pixel text-[8px] text-[#1a1c2c] bg-[#f0f7ff]/85 border-t-2 border-black select-none">
        ❄ QUIXAM XMAS EDITION • NO TIMER ❄
      </footer>
    </div>
  );
}
