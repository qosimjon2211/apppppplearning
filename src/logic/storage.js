import { defaultQuestions } from "../data/questions";
import { PARAMS, initial, ensureTopicSkills } from "./adapt";

export const STATE_KEY = "quizforge-v1";
export const QUESTIONS_KEY = "quizforge-questions-v1";
export const PARAMS_KEY = "quizforge-params-v1";
export const BOOKMARKS_KEY = "quizforge-bookmarks-v1";

export function loadQuestions() {
  try {
    const raw = JSON.parse(localStorage.getItem(QUESTIONS_KEY));
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch {
    // ignore invalid storage
  }
  return defaultQuestions;
}

export function saveQuestions(list) {
  try {
    localStorage.setItem(QUESTIONS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function loadParams() {
  try {
    const raw = JSON.parse(localStorage.getItem(PARAMS_KEY));
    if (raw && typeof raw.start === "number" && typeof raw.gain === "number") {
      return { ...PARAMS, ...raw };
    }
  } catch {
    // ignore
  }
  return PARAMS;
}

export function saveParams(params) {
  try {
    localStorage.setItem(PARAMS_KEY, JSON.stringify(params));
  } catch {
    // ignore
  }
}

export function loadState(topics, params = PARAMS) {
  try {
    const s = JSON.parse(localStorage.getItem(STATE_KEY));
    if (s?.skill && s.quizzes && s.log) {
      return ensureTopicSkills(s, topics, params);
    }
  } catch {
    // ignore
  }
  return initial(topics, params);
}

export function saveState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadBookmarks() {
  try {
    const raw = JSON.parse(localStorage.getItem(BOOKMARKS_KEY));
    if (Array.isArray(raw)) return raw;
  } catch {
    // ignore
  }
  return [];
}

export function saveBookmarks(ids) {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}
