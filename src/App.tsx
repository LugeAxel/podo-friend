import React, { useState, useEffect } from 'react';
import { PageType, MoodType, PomodoroConfig, UserStats } from './types';
import { Navbar } from './components/Navbar';
import { SurveyScreen } from './components/SurveyScreen';
import { FocusRoom } from './components/FocusRoom';
import { PodoChat } from './components/PodoChat';

const STORAGE_KEYS = {
  STATS: 'podo_user_stats_v1',
  MOOD: 'podo_last_mood_v1',
  CONFIG: 'podo_pomodoro_config_v1',
};

export default function App() {
  // Navigation: 3 Main Core MVP Screens
  const [currentPage, setCurrentPage] = useState<PageType>('survey');

  // Survey & Session State
  const [mood, setMood] = useState<MoodType>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MOOD);
      if (saved) return saved as MoodType;
    } catch {}
    return 'okay';
  });

  const [config, setConfig] = useState<PomodoroConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CONFIG);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      focusMinutes: 25,
      breakMinutes: 5,
      totalCycles: 3,
      currentCycle: 1,
      goal: 'General Study',
    };
  });

  // User stats & streak
  const [stats, setStats] = useState<UserStats>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.STATS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      completedSessions: 2,
      totalFocusMinutes: 50,
      currentStreak: 3,
      lastActiveDate: new Date().toISOString().split('T')[0],
      xp: 60,
    };
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MOOD, mood);
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
    } catch (e) {
      console.warn('Storage sync error', e);
    }
  }, [mood, config, stats]);

  // Handler: Start session from Survey screen
  const handleStartFromSurvey = (newConfig: PomodoroConfig, newMood: MoodType) => {
    setConfig(newConfig);
    setMood(newMood);
    setCurrentPage('focus');
  };

  // Handler: Session completion
  const handleSessionComplete = (_completedCycles: number, totalMinutes: number) => {
    const today = new Date().toISOString().split('T')[0];
    const isConsecutive = stats.lastActiveDate !== today;
    const newStreak = isConsecutive ? stats.currentStreak + 1 : Math.max(1, stats.currentStreak);

    setStats((prev) => ({
      completedSessions: prev.completedSessions + 1,
      totalFocusMinutes: prev.totalFocusMinutes + totalMinutes,
      currentStreak: newStreak,
      lastActiveDate: today,
      xp: prev.xp + 50,
    }));
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-gray-900 flex flex-col font-sans selection:bg-[#FFE0D9] selection:text-[#D43818]">
      {/* Persistent Top Navbar */}
      <Navbar
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        stats={stats}
        isSessionActive={currentPage === 'focus'}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 w-full pt-2">
        {currentPage === 'survey' && (
          <SurveyScreen
            initialMood={mood}
            onStartSession={handleStartFromSurvey}
            onNavigateToChat={() => setCurrentPage('chat')}
          />
        )}

        {currentPage === 'focus' && (
          <FocusRoom
            config={config}
            initialMood={mood}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onUpdateConfig={setConfig}
            onCompleteSession={handleSessionComplete}
            onNavigateToSurvey={() => setCurrentPage('survey')}
            onNavigateToChat={() => setCurrentPage('chat')}
          />
        )}

        {currentPage === 'chat' && (
          <PodoChat
            initialMood={mood}
            lastSessionMinutes={config.focusMinutes}
            onNavigateToFocus={() => setCurrentPage('focus')}
            onNavigateToSurvey={() => setCurrentPage('survey')}
          />
        )}
      </main>
    </div>
  );
}
