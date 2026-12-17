import React, { useCallback, useEffect, useState } from 'react';
import LivePixelBackground from './components/LivePixelBackground.jsx';
import PdfUploader from './components/PdfUploader.jsx';
import QuizArena from './components/QuizArena.jsx';
import ResultScreen from './components/ResultScreen.jsx';
import TopBar from './components/TopBar.jsx';
import { SAMPLE_DECK } from './data/sampleDeck.js';
import { applyAnswerKeyText, shuffleQuestions } from './utils/pdfParser.js';
import {
  clearSession,
  deleteSavedDeck,
  loadSavedDecks,
  loadSession,
  loadTheme,
  saveDeckToLibrary,
  saveSession,
  saveTheme,
  updateDeckBestScore,
  updateSavedDeckQuestionAnswer,
} from './utils/storage.js';
import { playSfx, setBgmTrack, stopAllBgm } from './utils/soundEffects.js';
import { usePwaInstall } from './utils/usePwaInstall.js';

const THEME_META_COLOR = {
  xmas: '#ffffff',
  meadow: '#ffffff',
  night: '#181d2c',
};

const EMPTY_SESSION = {
  screen: 'upload', // 'upload' | 'quiz' | 'result'
  deckTitle: '',
  questions: [],
  hasAnswerKey: true,
  selfCheckMode: false,
  studyMode: 'practice', // 'practice' | 'exam'
  examSecondsLeft: null,
  currentIndex: 0,
  selectedAnswers: {},
  selfCheckMarks: {},
  revealedHints: {},
  flaggedIds: {},
};

export default function App() {
  const pwaInstall = usePwaInstall();
  const [theme, setTheme] = useState(() => loadTheme());
  const [savedDecks, setSavedDecks] = useState(() => loadSavedDecks());
  const [session, setSession] = useState(() => {
    const saved = loadSession();
    return saved ? { ...EMPTY_SESSION, ...saved } : EMPTY_SESSION;
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bgmTrack, setBgmTrackState] = useState('off');
  const [customBgmName, setCustomBgmName] = useState('');
  const [customBgmUrl, setCustomBgmUrl] = useState('');

  // Sync theme attribute on <html> and mobile status-bar theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_META_COLOR[theme] || '#ffffff');
    }
  }, [theme]);

  // Sync active quiz/result session to localStorage
  useEffect(() => {
    if (session.screen === 'upload' || session.questions.length === 0) {
      clearSession();
    } else {
      saveSession(session);
    }
  }, [session]);

  // Countdown timer when in Timed Mock Exam mode
  useEffect(() => {
    if (
      session.screen !== 'quiz' ||
      session.studyMode !== 'exam' ||
      session.examSecondsLeft === null
    ) {
      return undefined;
    }
    if (session.examSecondsLeft <= 0) {
      playSfx('complete', soundEnabled);
      setSession((prev) => ({ ...prev, screen: 'result' }));
      return undefined;
    }
    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (prev.examSecondsLeft === null || prev.examSecondsLeft <= 0) {
          return prev;
        }
        return { ...prev, examSecondsLeft: prev.examSecondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session.screen, session.studyMode, session.examSecondsLeft, soundEnabled]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopAllBgm();
      if (customBgmUrl) URL.revokeObjectURL(customBgmUrl);
    };
  }, [customBgmUrl]);

  const handleSelectBgm = useCallback(
    (trackId) => {
      setBgmTrackState(trackId);
      setBgmTrack(trackId, customBgmUrl);
    },
    [customBgmUrl]
  );

  const handleUploadCustomBgm = useCallback(
    (file) => {
      if (customBgmUrl) URL.revokeObjectURL(customBgmUrl);
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      setCustomBgmUrl(url);
      setCustomBgmName(cleanName);
      setBgmTrackState('custom');
      setBgmTrack('custom', url);
    },
    [customBgmUrl]
  );

  const handleDeckLoaded = useCallback(
    ({
      title,
      questions,
      hasAnswerKey,
      selfCheckMode,
      studyMode = 'practice',
      examMinutes = null,
      skipLibrarySave = false,
    }) => {
      playSfx('complete', soundEnabled);
      if (!skipLibrarySave) {
        const updated = saveDeckToLibrary({
          title,
          questions,
          hasAnswerKey,
        });
        setSavedDecks(updated);
      }
      const randomized = shuffleQuestions(questions);
      setSession({
        screen: 'quiz',
        deckTitle: title,
        questions: randomized,
        hasAnswerKey,
        selfCheckMode,
        studyMode,
        examSecondsLeft:
          studyMode === 'exam' && examMinutes ? examMinutes * 60 : null,
        currentIndex: 0,
        selectedAnswers: {},
        selfCheckMarks: {},
        revealedHints: {},
        flaggedIds: {},
      });
    },
    [soundEnabled]
  );

  const handleLoadSample = useCallback(
    ({ studyMode = 'practice', examMinutes = null } = {}) => {
      handleDeckLoaded({
        title: SAMPLE_DECK.title,
        questions: SAMPLE_DECK.questions,
        hasAnswerKey: SAMPLE_DECK.hasAnswerKey,
        selfCheckMode: false,
        studyMode,
        examMinutes,
        skipLibrarySave: true,
      });
    },
    [handleDeckLoaded]
  );

  const handleOpenSavedDeck = useCallback(
    (deck, { studyMode = 'practice', examMinutes = null } = {}) => {
      handleDeckLoaded({
        title: deck.title,
        questions: deck.questions,
        hasAnswerKey: deck.hasAnswerKey,
        selfCheckMode: !deck.hasAnswerKey,
        studyMode,
        examMinutes,
      });
    },
    [handleDeckLoaded]
  );

  const handleDeleteSavedDeck = useCallback((deckId) => {
    setSavedDecks(deleteSavedDeck(deckId));
  }, []);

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

  const handleFixQuestionAnswer = useCallback(
    (questionId, correctLetter) => {
      playSfx('click', soundEnabled);
      setSession((prev) => {
        const updatedDecks = updateSavedDeckQuestionAnswer(
          prev.deckTitle,
          questionId,
          correctLetter
        );
        setSavedDecks(updatedDecks);
        return {
          ...prev,
          questions: prev.questions.map((q) =>
            q.id === questionId ? { ...q, correctAnswer: correctLetter } : q
          ),
        };
      });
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

  const handleToggleFlag = useCallback((questionId) => {
    setSession((prev) => ({
      ...prev,
      flaggedIds: {
        ...prev.flaggedIds,
        [questionId]: !prev.flaggedIds[questionId],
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
    setSession((prev) => {
      const total = prev.questions.length;
      let correct = 0;
      for (const q of prev.questions) {
        if (!q.correctAnswer) {
          if (prev.selfCheckMarks[q.id] === 'correct') correct += 1;
        } else if (prev.selectedAnswers[q.id] === q.correctAnswer) {
          correct += 1;
        }
      }
      if (total > 0) {
        const acc = Math.round((correct / total) * 100);
        setSavedDecks(updateDeckBestScore(prev.deckTitle, acc));
      }
      return { ...prev, screen: 'result' };
    });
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
        studyMode: 'practice',
        examSecondsLeft: null,
        deckTitle: prev.deckTitle.includes('(Review)')
          ? prev.deckTitle
          : `${prev.deckTitle} (Review)`,
        questions: randomizedMissed,
        currentIndex: 0,
        selectedAnswers: {},
        selfCheckMarks: {},
        revealedHints: {},
        flaggedIds: {},
      }));
    },
    [soundEnabled]
  );

  const handleShuffleReplayAll = useCallback(() => {
    playSfx('complete', soundEnabled);
    setSession((prev) => ({
      ...prev,
      screen: 'quiz',
      studyMode: 'practice',
      examSecondsLeft: null,
      questions: shuffleQuestions(prev.questions),
      currentIndex: 0,
      selectedAnswers: {},
      selfCheckMarks: {},
      revealedHints: {},
      flaggedIds: {},
    }));
  }, [soundEnabled]);

  const handleReset = useCallback(() => {
    clearSession();
    setSession(EMPTY_SESSION);
  }, []);

  const isCompactBg = session.screen !== 'upload';

  return (
    <div className="min-h-screen relative flex flex-col">
      <LivePixelBackground theme={theme} compact={isCompactBg} />

      <TopBar
        theme={theme}
        onChangeTheme={setTheme}
        bgmTrack={bgmTrack}
        customBgmName={customBgmName}
        onSelectBgm={handleSelectBgm}
        onUploadCustomBgm={handleUploadCustomBgm}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        deckTitle={session.screen !== 'upload' ? session.deckTitle : ''}
        showExit={session.screen === 'quiz'}
        onExit={handleReset}
        pwaInstall={pwaInstall}
      />

      <div className="relative z-10 flex-1 flex flex-col justify-start w-full">
        {session.screen === 'upload' && (
          <PdfUploader
            theme={theme}
            savedDecks={savedDecks}
            pwaInstall={pwaInstall}
            onDeckLoaded={handleDeckLoaded}
            onLoadSample={handleLoadSample}
            onOpenSavedDeck={handleOpenSavedDeck}
            onDeleteSavedDeck={handleDeleteSavedDeck}
          />
        )}

        {session.screen === 'quiz' && session.questions.length > 0 && (
          <QuizArena
            theme={theme}
            questions={session.questions}
            currentIndex={session.currentIndex}
            selectedAnswers={session.selectedAnswers}
            selfCheckMarks={session.selfCheckMarks}
            revealedHints={session.revealedHints}
            flaggedIds={session.flaggedIds}
            studyMode={session.studyMode}
            examSecondsLeft={session.examSecondsLeft}
            soundEnabled={soundEnabled}
            onSelectAnswer={handleSelectAnswer}
            onSelfCheckMark={handleSelfCheckMark}
            onApplyAnswerKey={handleApplyAnswerKey}
            onFixQuestionAnswer={handleFixQuestionAnswer}
            onToggleHint={handleToggleHint}
            onToggleFlag={handleToggleFlag}
            onNavigate={handleNavigate}
            onFinish={handleFinish}
          />
        )}

        {session.screen === 'result' && session.questions.length > 0 && (
          <ResultScreen
            theme={theme}
            deckTitle={session.deckTitle}
            questions={session.questions}
            selectedAnswers={session.selectedAnswers}
            selfCheckMarks={session.selfCheckMarks}
            flaggedIds={session.flaggedIds}
            onRetryMissed={handleRetryMissed}
            onShuffleReplayAll={handleShuffleReplayAll}
            onPlayAgainNewPdf={handleReset}
          />
        )}
      </div>
    </div>
  );
}
