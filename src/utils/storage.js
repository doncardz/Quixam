const SESSION_KEY = 'quixam_session_v2';
const DECKS_KEY = 'quixam_saved_decks_v1';
const THEME_KEY = 'quixam_theme_v1';

export function loadSession() {
  try {
    const raw =
      window.localStorage.getItem(SESSION_KEY) ||
      window.localStorage.getItem('quixam_session_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY);
      return;
    }
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem('quixam_session_v1');
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'xmas' || saved === 'meadow' || saved === 'night') {
      return saved;
    }
    return 'xmas';
  } catch {
    return 'xmas';
  }
}

export function saveTheme(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedDecks() {
  try {
    const raw = window.localStorage.getItem(DECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDeckToLibrary({ id, title, questions, hasAnswerKey }) {
  try {
    const existing = loadSavedDecks();
    const deckId = id || `deck-${Date.now()}`;
    const prev = existing.find((d) => d.id === deckId || d.title === title);
    const entry = {
      id: prev?.id || deckId,
      title,
      questions,
      hasAnswerKey: Boolean(hasAnswerKey),
      questionCount: questions.length,
      bestAccuracy: prev?.bestAccuracy ?? null,
      lastPlayedAt: Date.now(),
    };

    const filtered = existing.filter((d) => d.id !== entry.id);
    const next = [entry, ...filtered].slice(0, 8);
    window.localStorage.setItem(DECKS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return loadSavedDecks();
  }
}

export function updateDeckBestScore(title, accuracy) {
  try {
    const existing = loadSavedDecks();
    const next = existing.map((d) => {
      if (d.title !== title) return d;
      const best =
        d.bestAccuracy === null ? accuracy : Math.max(d.bestAccuracy, accuracy);
      return { ...d, bestAccuracy: best, lastPlayedAt: Date.now() };
    });
    window.localStorage.setItem(DECKS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return loadSavedDecks();
  }
}

export function updateSavedDeckQuestionAnswer(title, questionId, correctLetter) {
  try {
    const existing = loadSavedDecks();
    const cleanTitle = title.replace(/\s*\(Review\)\s*$/i, '');
    const next = existing.map((d) => {
      if (d.title !== cleanTitle && d.title !== title) return d;
      const updatedQuestions = (d.questions || []).map((q) =>
        q.id === questionId ? { ...q, correctAnswer: correctLetter } : q
      );
      return { ...d, questions: updatedQuestions, hasAnswerKey: true };
    });
    window.localStorage.setItem(DECKS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return loadSavedDecks();
  }
}

export function deleteSavedDeck(deckId) {
  try {
    const existing = loadSavedDecks();
    const next = existing.filter((d) => d.id !== deckId);
    window.localStorage.setItem(DECKS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return loadSavedDecks();
  }
}
