export type PageType = 'survey' | 'focus' | 'chat';

export type MoodType = 'energetic' | 'okay' | 'tired' | 'overwhelmed' | 'distracted';

export type TimerState = 'IDLE' | 'FOCUSING' | 'PAUSED' | 'BREAK' | 'COMPLETED' | 'RECOVERY_PROMPT';

export type PauseReason = 'distracted' | 'tired' | 'overwhelmed' | 'need_break' | 'other';

export type MascotEmotion = 'happy' | 'focused' | 'tired' | 'relaxed' | 'celebrating' | 'encouraging' | 'concerned';

export interface PomodoroConfig {
  focusMinutes: number;
  breakMinutes: number;
  totalCycles: number;
  currentCycle: number;
  goal: string;
}

export interface SurveyState {
  mood: MoodType;
  usualStudyMinutes: number;
  goal: string;
  recommendedConfig?: PomodoroConfig;
  companionRecommendation?: string;
  reasoning?: string;
}

export interface FocusSessionLog {
  id: string;
  focusMinutes: number;
  breakMinutes: number;
  cyclesCompleted: number;
  totalCycles: number;
  completedAt: string;
  goal: string;
  initialMood: MoodType;
  pauseCount: number;
  pauseReasons: PauseReason[];
}

export interface CompanionReaction {
  message: string;
  tone: 'focused' | 'caring' | 'celebratory' | 'recovery';
  suggestedAction?: 'none' | 'short_break' | 'breathing' | 'stretch' | 'water' | 'shorter_session';
  mascotEmotion: MascotEmotion;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mascotEmotion?: MascotEmotion;
  suggestedActions?: string[];
  timestamp: string | Date;
}

export interface UserStats {
  completedSessions: number;
  totalFocusMinutes: number;
  currentStreak: number;
  lastActiveDate: string;
  xp: number;
}
