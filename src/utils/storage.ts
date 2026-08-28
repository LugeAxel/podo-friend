import { FocusSessionLog, MoodType, PomodoroConfig, UserStats } from '../types';

const STORAGE_KEYS = {
  STATS: 'podo_user_stats_v1',
  MOOD: 'podo_last_mood_v1',
  CONFIG: 'podo_pomodoro_config_v1',
  LOGS: 'podo_session_logs_v1',
};

export const DEFAULT_CONFIG: PomodoroConfig = {
  focusMinutes: 25,
  breakMinutes: 5,
  totalCycles: 3,
  currentCycle: 1,
  goal: 'General Study',
};

export const DEFAULT_STATS: UserStats = {
  completedSessions: 2,
  totalFocusMinutes: 50,
  currentStreak: 2,
  lastActiveDate: new Date().toISOString().split('T')[0],
  xp: 40,
};

export function getTodayDateString(): string {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

export function loadUserStats(): UserStats {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.STATS);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.warn('Failed to load user stats', e);
  }
  return DEFAULT_STATS;
}

export function saveUserStats(stats: UserStats): void {
  try {
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
  } catch (e) {
    console.warn('Failed to save user stats', e);
  }
}

export function loadSessionLogs(): FocusSessionLog[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.warn('Failed to load logs', e);
  }
  return [];
}

export function saveSessionLogs(logs: FocusSessionLog[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  } catch (e) {
    console.warn('Failed to save logs', e);
  }
}
