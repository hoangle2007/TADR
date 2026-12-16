import React, { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import type {
  ActiveMockSession,
  ExamQuestion,
  LastVisitedLocation,
  MockExamRecord,
  UserProgressState,
} from '../types/exam';
import { isAnswerCorrect } from '../utils/grading';

export const STORAGE_KEY = 'ontadr_state_v1';

export function createInitialProgressState(): UserProgressState {
  let prefersDark = false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return {
    version: 1,
    attempts: {},
    flags: {},
    writingDrafts: {},
    writingChecks: {},
    mockHistory: [],
    activeMockSessions: {},
    preferences: {
      theme: prefersDark ? 'dark' : 'light',
      fontSize: 'normal',
      instantCheck: true,
    },
    lastVisited: null,
  };
}

function loadStateFromStorage(): UserProgressState {
  const fallback = createInitialProgressState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      version: 1,
      attempts: parsed.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {},
      flags: parsed.flags && typeof parsed.flags === 'object' ? parsed.flags : {},
      writingDrafts:
        parsed.writingDrafts && typeof parsed.writingDrafts === 'object'
          ? parsed.writingDrafts
          : {},
      writingChecks:
        parsed.writingChecks && typeof parsed.writingChecks === 'object'
          ? parsed.writingChecks
          : {},
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
      activeMockSessions:
        parsed.activeMockSessions && typeof parsed.activeMockSessions === 'object'
          ? parsed.activeMockSessions
          : {},
      preferences: {
        theme: parsed.preferences?.theme === 'dark' ? 'dark' : 'light',
        fontSize: parsed.preferences?.fontSize === 'large' ? 'large' : 'normal',
        instantCheck:
          typeof parsed.preferences?.instantCheck === 'boolean'
            ? parsed.preferences.instantCheck
            : true,
      },
      lastVisited: parsed.lastVisited ?? null,
    };
  } catch {
    return fallback;
  }
}

type ProgressAction =
  | {
      type: 'SET_ANSWER';
      question: ExamQuestion;
      answer: string;
      checkNow: boolean;
    }
  | {
      type: 'CHECK_QUESTIONS';
      questions: ExamQuestion[];
    }
  | {
      type: 'RESET_QUESTIONS';
      questionIds: string[];
    }
  | {
      type: 'TOGGLE_FLAG';
      questionId: string;
    }
  | {
      type: 'SET_WRITING_DRAFT';
      questionId: string;
      text: string;
    }
  | {
      type: 'TOGGLE_WRITING_CHECK';
      questionId: string;
      index: number;
      totalItems: number;
    }
  | {
      type: 'MARK_MASTERED';
      questionId: string;
    }
  | {
      type: 'SAVE_MOCK_RESULT';
      record: MockExamRecord;
      questions: ExamQuestion[];
    }
  | {
      type: 'SAVE_MOCK_SESSION';
      session: ActiveMockSession;
    }
  | {
      type: 'CLEAR_MOCK_SESSION';
      paperId: string;
    }
  | {
      type: 'SET_THEME';
      theme: 'light' | 'dark';
    }
  | {
      type: 'SET_FONT_SIZE';
      fontSize: 'normal' | 'large';
    }
  | {
      type: 'SET_INSTANT_CHECK';
      instantCheck: boolean;
    }
  | {
      type: 'SET_LAST_VISITED';
      location: LastVisitedLocation;
    }
  | {
      type: 'IMPORT_STATE';
      state: UserProgressState;
    }
  | {
      type: 'RESET_ALL';
    };

function progressReducer(state: UserProgressState, action: ProgressAction): UserProgressState {
  const now = new Date().toISOString();

  switch (action.type) {
    case 'SET_ANSWER': {
      const { question, answer, checkNow } = action;
      const prev = state.attempts[question.id];
      const correct = checkNow ? isAnswerCorrect(question, answer) : false;
      const hasAnswer = answer.trim().length > 0;

      return {
        ...state,
        attempts: {
          ...state.attempts,
          [question.id]: {
            questionId: question.id,
            answer,
            checked: checkNow && hasAnswer,
            isCorrect: checkNow && hasAnswer ? correct : prev?.isCorrect ?? false,
            everWrong:
              (prev?.everWrong ?? false) || (checkNow && hasAnswer && !correct),
            masteredMistake:
              checkNow && hasAnswer && !correct
                ? false
                : prev?.masteredMistake ?? false,
            attemptsCount:
              checkNow && hasAnswer
                ? (prev?.attemptsCount ?? 0) + 1
                : prev?.attemptsCount ?? 0,
            updatedAt: now,
          },
        },
      };
    }

    case 'CHECK_QUESTIONS': {
      const nextAttempts = { ...state.attempts };
      for (const question of action.questions) {
        const prev = nextAttempts[question.id];
        const answer =
          question.type === 'writing'
            ? state.writingDrafts[question.id] ?? prev?.answer ?? ''
            : prev?.answer ?? '';
        const hasAnswer = answer.trim().length > 0;
        const correct = hasAnswer ? isAnswerCorrect(question, answer) : false;

        nextAttempts[question.id] = {
          questionId: question.id,
          answer,
          checked: true,
          isCorrect: correct,
          everWrong: (prev?.everWrong ?? false) || !correct,
          masteredMistake: !correct ? false : prev?.masteredMistake ?? false,
          attemptsCount: (prev?.attemptsCount ?? 0) + 1,
          updatedAt: now,
        };
      }
      return {
        ...state,
        attempts: nextAttempts,
      };
    }

    case 'RESET_QUESTIONS': {
      const nextAttempts = { ...state.attempts };
      for (const qId of action.questionIds) {
        const prev = nextAttempts[qId];
        if (prev) {
          nextAttempts[qId] = {
            ...prev,
            answer: '',
            checked: false,
            isCorrect: false,
            updatedAt: now,
          };
        }
      }
      return {
        ...state,
        attempts: nextAttempts,
      };
    }

    case 'TOGGLE_FLAG': {
      const current = Boolean(state.flags[action.questionId]);
      const nextFlags = { ...state.flags };
      if (current) {
        delete nextFlags[action.questionId];
      } else {
        nextFlags[action.questionId] = true;
      }
      return {
        ...state,
        flags: nextFlags,
      };
    }

    case 'SET_WRITING_DRAFT': {
      return {
        ...state,
        writingDrafts: {
          ...state.writingDrafts,
          [action.questionId]: action.text,
        },
      };
    }

    case 'TOGGLE_WRITING_CHECK': {
      const existing =
        state.writingChecks[action.questionId] ??
        Array.from({ length: action.totalItems }, () => false);
      const next = Array.from({ length: Math.max(action.totalItems, existing.length) }, (_, idx) =>
        idx === action.index ? !existing[idx] : Boolean(existing[idx])
      );
      return {
        ...state,
        writingChecks: {
          ...state.writingChecks,
          [action.questionId]: next,
        },
      };
    }

    case 'MARK_MASTERED': {
      const prev = state.attempts[action.questionId];
      const nextFlags = { ...state.flags };
      delete nextFlags[action.questionId];
      return {
        ...state,
        flags: nextFlags,
        attempts: prev
          ? {
              ...state.attempts,
              [action.questionId]: {
                ...prev,
                masteredMistake: true,
                updatedAt: now,
              },
            }
          : state.attempts,
      };
    }

    case 'SAVE_MOCK_RESULT': {
      const { record, questions } = action;
      const nextAttempts = { ...state.attempts };
      const nextFlags = { ...state.flags };

      for (const qId of record.flaggedIds) {
        nextFlags[qId] = true;
      }

      for (const question of questions) {
        const answer = record.answers[question.id] ?? '';
        if (question.type === 'writing') continue;
        const correct = isAnswerCorrect(question, answer);
        const prev = nextAttempts[question.id];
        nextAttempts[question.id] = {
          questionId: question.id,
          answer,
          checked: true,
          isCorrect: correct,
          everWrong: (prev?.everWrong ?? false) || !correct,
          masteredMistake: !correct ? false : prev?.masteredMistake ?? false,
          attemptsCount: (prev?.attemptsCount ?? 0) + 1,
          updatedAt: now,
        };
      }

      const nextSessions = { ...state.activeMockSessions };
      delete nextSessions[record.paperId];

      return {
        ...state,
        attempts: nextAttempts,
        flags: nextFlags,
        mockHistory: [record, ...state.mockHistory].slice(0, 30),
        activeMockSessions: nextSessions,
      };
    }

    case 'SAVE_MOCK_SESSION': {
      return {
        ...state,
        activeMockSessions: {
          ...state.activeMockSessions,
          [action.session.paperId]: action.session,
        },
      };
    }

    case 'CLEAR_MOCK_SESSION': {
      const nextSessions = { ...state.activeMockSessions };
      delete nextSessions[action.paperId];
      return {
        ...state,
        activeMockSessions: nextSessions,
      };
    }

    case 'SET_THEME':
      return {
        ...state,
        preferences: { ...state.preferences, theme: action.theme },
      };

    case 'SET_FONT_SIZE':
      return {
        ...state,
        preferences: { ...state.preferences, fontSize: action.fontSize },
      };

    case 'SET_INSTANT_CHECK':
      return {
        ...state,
        preferences: { ...state.preferences, instantCheck: action.instantCheck },
      };

    case 'SET_LAST_VISITED':
      return {
        ...state,
        lastVisited: action.location,
      };

    case 'IMPORT_STATE':
      return {
        ...action.state,
        version: 1,
      };

    case 'RESET_ALL': {
      const fresh = createInitialProgressState();
      return {
        ...fresh,
        preferences: state.preferences,
      };
    }

    default:
      return state;
  }
}

interface ProgressContextValue {
  state: UserProgressState;
  setAnswer: (question: ExamQuestion, answer: string, checkNow: boolean) => void;
  checkQuestions: (questions: ExamQuestion[]) => void;
  resetQuestions: (questionIds: string[]) => void;
  toggleFlag: (questionId: string) => void;
  setWritingDraft: (questionId: string, text: string) => void;
  toggleWritingCheck: (questionId: string, index: number, totalItems: number) => void;
  markMastered: (questionId: string) => void;
  saveMockResult: (record: MockExamRecord, questions: ExamQuestion[]) => void;
  saveMockSession: (session: ActiveMockSession) => void;
  clearMockSession: (paperId: string) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setFontSize: (size: 'normal' | 'large') => void;
  toggleFontSize: () => void;
  setInstantCheck: (enabled: boolean) => void;
  setLastVisited: (location: LastVisitedLocation) => void;
  exportProgressJson: () => string;
  importProgressJson: (rawJson: string) => { ok: boolean; error?: string };
  resetAllProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(progressReducer, undefined, loadStateFromStorage);

  // Sync theme & font-size attributes to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.preferences.theme);
    root.classList.toggle('dark', state.preferences.theme === 'dark');
    root.setAttribute('data-font-size', state.preferences.fontSize);
  }, [state.preferences.theme, state.preferences.fontSize]);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded or disabled — fail gracefully
    }
  }, [state]);

  const setAnswer = useCallback(
    (question: ExamQuestion, answer: string, checkNow: boolean) => {
      dispatch({ type: 'SET_ANSWER', question, answer, checkNow });
    },
    []
  );

  const checkQuestions = useCallback((questions: ExamQuestion[]) => {
    dispatch({ type: 'CHECK_QUESTIONS', questions });
  }, []);

  const resetQuestions = useCallback((questionIds: string[]) => {
    dispatch({ type: 'RESET_QUESTIONS', questionIds });
  }, []);

  const toggleFlag = useCallback((questionId: string) => {
    dispatch({ type: 'TOGGLE_FLAG', questionId });
  }, []);

  const setWritingDraft = useCallback((questionId: string, text: string) => {
    dispatch({ type: 'SET_WRITING_DRAFT', questionId, text });
  }, []);

  const toggleWritingCheck = useCallback(
    (questionId: string, index: number, totalItems: number) => {
      dispatch({ type: 'TOGGLE_WRITING_CHECK', questionId, index, totalItems });
    },
    []
  );

  const markMastered = useCallback((questionId: string) => {
    dispatch({ type: 'MARK_MASTERED', questionId });
  }, []);

  const saveMockResult = useCallback(
    (record: MockExamRecord, questions: ExamQuestion[]) => {
      dispatch({ type: 'SAVE_MOCK_RESULT', record, questions });
    },
    []
  );

  const saveMockSession = useCallback((session: ActiveMockSession) => {
    dispatch({ type: 'SAVE_MOCK_SESSION', session });
  }, []);

  const clearMockSession = useCallback((paperId: string) => {
    dispatch({ type: 'CLEAR_MOCK_SESSION', paperId });
  }, []);

  const setTheme = useCallback((theme: 'light' | 'dark') => {
    dispatch({ type: 'SET_THEME', theme });
  }, []);

  const toggleTheme = useCallback(() => {
    dispatch({
      type: 'SET_THEME',
      theme: state.preferences.theme === 'dark' ? 'light' : 'dark',
    });
  }, [state.preferences.theme]);

  const setFontSize = useCallback((fontSize: 'normal' | 'large') => {
    dispatch({ type: 'SET_FONT_SIZE', fontSize });
  }, []);

  const toggleFontSize = useCallback(() => {
    dispatch({
      type: 'SET_FONT_SIZE',
      fontSize: state.preferences.fontSize === 'large' ? 'normal' : 'large',
    });
  }, [state.preferences.fontSize]);

  const setInstantCheck = useCallback((instantCheck: boolean) => {
    dispatch({ type: 'SET_INSTANT_CHECK', instantCheck });
  }, []);

  const setLastVisited = useCallback((location: LastVisitedLocation) => {
    dispatch({ type: 'SET_LAST_VISITED', location });
  }, []);

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importProgressJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<UserProgressState>;
        if (!parsed || typeof parsed !== 'object' || typeof parsed.attempts !== 'object') {
          return {
            ok: false,
            error: 'Tệp JSON không đúng định dạng tiến độ OnThiTiengAnhDauRa.',
          };
        }
        const merged: UserProgressState = {
          version: 1,
          attempts: parsed.attempts ?? {},
          flags: parsed.flags ?? {},
          writingDrafts: parsed.writingDrafts ?? {},
          writingChecks: parsed.writingChecks ?? {},
          mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
          activeMockSessions: parsed.activeMockSessions ?? {},
          preferences: {
            theme: parsed.preferences?.theme === 'dark' ? 'dark' : state.preferences.theme,
            fontSize:
              parsed.preferences?.fontSize === 'large' ? 'large' : state.preferences.fontSize,
            instantCheck:
              typeof parsed.preferences?.instantCheck === 'boolean'
                ? parsed.preferences.instantCheck
                : state.preferences.instantCheck,
          },
          lastVisited: parsed.lastVisited ?? null,
        };
        dispatch({ type: 'IMPORT_STATE', state: merged });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại tệp.' };
      }
    },
    [state.preferences]
  );

  const resetAllProgress = useCallback(() => {
    dispatch({ type: 'RESET_ALL' });
  }, []);

  return (
    <ProgressContext.Provider
      value={{
        state,
        setAnswer,
        checkQuestions,
        resetQuestions,
        toggleFlag,
        setWritingDraft,
        toggleWritingCheck,
        markMastered,
        saveMockResult,
        saveMockSession,
        clearMockSession,
        setTheme,
        toggleTheme,
        setFontSize,
        toggleFontSize,
        setInstantCheck,
        setLastVisited,
        exportProgressJson,
        importProgressJson,
        resetAllProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
};

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used within ProgressProvider');
  }
  return ctx;
}
