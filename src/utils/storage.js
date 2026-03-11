/**
 * storage.js — Unified storage helpers for Pomodoro extension.
 * Works in both Chrome Extension (chrome.storage.local) and browser dev (localStorage).
 *
 * Data schema:
 *   focusHistory: { 'YYYY-MM-DD': { totalSec: number, tasksDone: number } }
 *   focusData:    { focusSeconds: number, focusDate: 'YYYY-MM-DD' }  ← today cache
 */

const isChromeExt = () =>
  typeof chrome !== 'undefined' && chrome?.storage?.local;

/* ── Low-level get/set ── */

export const storageGet = (keys) =>
  new Promise((resolve) => {
    if (isChromeExt()) {
      chrome.storage.local.get(keys, resolve);
    } else {
      const result = {};
      (Array.isArray(keys) ? keys : [keys]).forEach((k) => {
        try {
          const raw = localStorage.getItem(k);
          result[k] = raw ? JSON.parse(raw) : undefined;
        } catch {
          result[k] = undefined;
        }
      });
      resolve(result);
    }
  });

export const storageSet = (obj) =>
  new Promise((resolve) => {
    if (isChromeExt()) {
      chrome.storage.local.set(obj, resolve);
    } else {
      Object.entries(obj).forEach(([k, v]) =>
        localStorage.setItem(k, JSON.stringify(v))
      );
      resolve();
    }
  });

/* ── Today key ── */
export const todayKey = () => new Date().toISOString().slice(0, 10);

/* ── Focus History ──────────────────────────────────────────────────
   history shape: { 'YYYY-MM-DD': { totalSec: number, tasksDone: number } }
─────────────────────────────────────────────────────────────────── */

export const loadFocusHistory = async () => {
  const res = await storageGet(['focusHistory']);
  return res.focusHistory || {};
};

/**
 * Increment today's focus seconds in history by `delta` (default 1).
 * Also syncs the legacy focusData key so the main timer still works.
 */
export const addFocusSecond = async (newTodayTotal) => {
  const key = todayKey();
  const res = await storageGet(['focusHistory']);
  const history = res.focusHistory || {};

  history[key] = {
    totalSec: newTodayTotal,
    tasksDone: history[key]?.tasksDone || 0,
  };

  await storageSet({
    focusHistory: history,
    // Keep legacy key in sync so existing code still reads today's time
    focusData: { focusSeconds: newTodayTotal, focusDate: key },
    // Also keep legacy chrome.storage keys
    focusSeconds: newTodayTotal,
    focusDate: key,
  });
};

/**
 * Increment today's tasksDone count by 1.
 */
export const incrementTasksDone = async () => {
  const key = todayKey();
  const res = await storageGet(['focusHistory']);
  const history = res.focusHistory || {};

  history[key] = {
    totalSec: history[key]?.totalSec || 0,
    tasksDone: (history[key]?.tasksDone || 0) + 1,
  };

  await storageSet({ focusHistory: history });
};

/**
 * Decrement today's tasksDone count by 1 (when un-completing a task).
 */
export const decrementTasksDone = async () => {
  const key = todayKey();
  const res = await storageGet(['focusHistory']);
  const history = res.focusHistory || {};

  history[key] = {
    totalSec: history[key]?.totalSec || 0,
    tasksDone: Math.max(0, (history[key]?.tasksDone || 0) - 1),
  };

  await storageSet({ focusHistory: history });
};
