import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  TimerState,
  MoodType,
  PomodoroConfig,
  PauseReason,
  MascotEmotion,
  CompanionReaction,
} from '../types';
import { Mascot } from './Mascot';
import { soundManager } from '../utils/audio';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Coffee,
  Sparkles,
  MessageSquareText,
  CheckCircle2,
  Wind,
  AlertCircle,
  Moon,
  Shuffle,
  Eye,
  Sliders,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

interface FocusRoomProps {
  config: PomodoroConfig;
  initialMood: MoodType;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onUpdateConfig: (newConfig: PomodoroConfig) => void;
  onCompleteSession: (completedCycles: number, totalMinutes: number) => void;
  onNavigateToSurvey: () => void;
  onNavigateToChat: () => void;
}

export const FocusRoom: React.FC<FocusRoomProps> = ({
  config,
  initialMood,
  soundEnabled,
  onToggleSound,
  onUpdateConfig,
  onCompleteSession,
  onNavigateToSurvey,
  onNavigateToChat,
}) => {
  // State Machine
  const [timerState, setTimerState] = useState<TimerState>('IDLE');
  const [currentCycle, setCurrentCycle] = useState<number>(1);
  const [isBreakMode, setIsBreakMode] = useState<boolean>(false);

  // Timestamp-based Timer
  const [durationSeconds, setDurationSeconds] = useState<number>(config.focusMinutes * 60);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(config.focusMinutes * 60);
  const targetEndTimestampRef = useRef<number | null>(null);

  // Companion AI state
  const [companion, setCompanion] = useState<CompanionReaction>({
    message: "Ready to focus! Settle in comfortably and let's work smoothly together.",
    tone: 'focused',
    suggestedAction: 'none',
    mascotEmotion: initialMood === 'tired' ? 'tired' : initialMood === 'overwhelmed' ? 'concerned' : 'happy',
  });
  const [isLoadingAI, setIsLoadingAI] = useState<boolean>(false);
  const [selectedPauseReason, setSelectedPauseReason] = useState<PauseReason | null>(null);

  // Mini Zen Breathing Exercise
  const [isBreathingReset, setIsBreathingReset] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathSeconds, setBreathSeconds] = useState<number>(120);

  // Config Accordion
  const [showConfigDrawer, setShowConfigDrawer] = useState<boolean>(false);
  const [editFocus, setEditFocus] = useState<number>(config.focusMinutes);
  const [editBreak, setEditBreak] = useState<number>(config.breakMinutes);
  const [editCycles, setEditCycles] = useState<number>(config.totalCycles);

  // Synchronize with external config changes if IDLE
  useEffect(() => {
    if (timerState === 'IDLE') {
      const secs = (isBreakMode ? config.breakMinutes : config.focusMinutes) * 60;
      setDurationSeconds(secs);
      setRemainingSeconds(secs);
      setEditFocus(config.focusMinutes);
      setEditBreak(config.breakMinutes);
      setEditCycles(config.totalCycles);
    }
  }, [config, isBreakMode]);

  // Request AI Companion Reaction
  const triggerCompanionEvent = async (
    event: 'start' | 'pause' | 'resume' | 'break' | 'complete' | 'recovery_prompt',
    pauseReason?: PauseReason
  ) => {
    setIsLoadingAI(true);
    try {
      const res = await fetch('/api/ai/companion-react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event,
          mood: initialMood,
          pauseReason,
          session: {
            focusMinutes: config.focusMinutes,
            breakMinutes: config.breakMinutes,
            cycle: currentCycle,
            totalCycles: config.totalCycles,
            remainingSeconds,
          },
        }),
      });
      const data = await res.json();
      setCompanion(data);
    } catch (err) {
      console.warn('Companion reaction fallback', err);
    } finally {
      setIsLoadingAI(false);
    }
  };

  // Timestamp Timer Loop
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (timerState === 'FOCUSING' || timerState === 'BREAK') {
      interval = setInterval(() => {
        if (!targetEndTimestampRef.current) return;
        const now = Date.now();
        const diff = Math.max(0, Math.ceil((targetEndTimestampRef.current - now) / 1000));
        setRemainingSeconds(diff);

        if (diff <= 0) {
          handlePhaseComplete();
        }
      }, 250);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerState, isBreakMode, currentCycle, config]);

  // Breathing loop
  useEffect(() => {
    let breathTimer: NodeJS.Timeout | null = null;
    let phaseInterval: NodeJS.Timeout | null = null;

    if (isBreathingReset) {
      breathTimer = setInterval(() => {
        setBreathSeconds((prev) => {
          if (prev <= 1) {
            setIsBreathingReset(false);
            return 120;
          }
          return prev - 1;
        });
      }, 1000);

      phaseInterval = setInterval(() => {
        setBreathPhase((prev) => {
          if (prev === 'Inhale') return 'Hold';
          if (prev === 'Hold') return 'Exhale';
          return 'Inhale';
        });
      }, 4000);
    }

    return () => {
      if (breathTimer) clearInterval(breathTimer);
      if (phaseInterval) clearInterval(phaseInterval);
    };
  }, [isBreathingReset]);

  // Mascot Emotion Mapping
  const getMascotEmotion = (): MascotEmotion => {
    switch (timerState) {
      case 'FOCUSING':
        return 'focused';
      case 'PAUSED':
        return 'concerned';
      case 'BREAK':
        return 'relaxed';
      case 'COMPLETED':
        return 'celebrating';
      case 'RECOVERY_PROMPT':
        return 'concerned';
      case 'IDLE':
      default:
        return companion.mascotEmotion || (initialMood === 'tired' ? 'tired' : initialMood === 'overwhelmed' ? 'concerned' : 'happy');
    }
  };

  // Start
  const handleStart = () => {
    soundManager.playClick();
    const duration = (isBreakMode ? config.breakMinutes : config.focusMinutes) * 60;
    setDurationSeconds(duration);
    setRemainingSeconds(duration);
    targetEndTimestampRef.current = Date.now() + duration * 1000;
    setTimerState(isBreakMode ? 'BREAK' : 'FOCUSING');
    setSelectedPauseReason(null);
    triggerCompanionEvent(isBreakMode ? 'break' : 'start');
  };

  // Pause
  const handlePause = () => {
    soundManager.playClick();
    setTimerState('PAUSED');
    targetEndTimestampRef.current = null;
    triggerCompanionEvent('pause');
  };

  // Resume
  const handleResume = () => {
    soundManager.playClick();
    targetEndTimestampRef.current = Date.now() + remainingSeconds * 1000;
    setTimerState(isBreakMode ? 'BREAK' : 'FOCUSING');
    setSelectedPauseReason(null);
    triggerCompanionEvent('resume');
  };

  // Reset
  const handleReset = () => {
    soundManager.playClick();
    setTimerState('IDLE');
    targetEndTimestampRef.current = null;
    const initialSecs = (isBreakMode ? config.breakMinutes : config.focusMinutes) * 60;
    setRemainingSeconds(initialSecs);
    setDurationSeconds(initialSecs);
    setSelectedPauseReason(null);
  };

  // Skip
  const handleSkipToBreak = () => {
    soundManager.playClick();
    if (!isBreakMode) {
      setIsBreakMode(true);
      const breakSecs = config.breakMinutes * 60;
      setDurationSeconds(breakSecs);
      setRemainingSeconds(breakSecs);
      targetEndTimestampRef.current = Date.now() + breakSecs * 1000;
      setTimerState('BREAK');
      triggerCompanionEvent('break');
    } else {
      setIsBreakMode(false);
      const focusSecs = config.focusMinutes * 60;
      setDurationSeconds(focusSecs);
      setRemainingSeconds(focusSecs);
      targetEndTimestampRef.current = Date.now() + focusSecs * 1000;
      setTimerState('FOCUSING');
      triggerCompanionEvent('resume');
    }
  };

  // Completion
  const handlePhaseComplete = () => {
    soundManager.playSessionComplete();

    if (!isBreakMode) {
      if (currentCycle >= config.totalCycles) {
        setTimerState('COMPLETED');
        targetEndTimestampRef.current = null;
        triggerCompanionEvent('complete');
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
        });
        onCompleteSession(config.totalCycles, config.focusMinutes * config.totalCycles);
      } else {
        setIsBreakMode(true);
        const breakSecs = config.breakMinutes * 60;
        setDurationSeconds(breakSecs);
        setRemainingSeconds(breakSecs);
        targetEndTimestampRef.current = Date.now() + breakSecs * 1000;
        setTimerState('BREAK');

        if (currentCycle >= 2) {
          triggerCompanionEvent('recovery_prompt');
        } else {
          triggerCompanionEvent('break');
        }
      }
    } else {
      const nextCycle = currentCycle + 1;
      setCurrentCycle(nextCycle);
      setIsBreakMode(false);
      const focusSecs = config.focusMinutes * 60;
      setDurationSeconds(focusSecs);
      setRemainingSeconds(focusSecs);
      targetEndTimestampRef.current = Date.now() + focusSecs * 1000;
      setTimerState('FOCUSING');
      triggerCompanionEvent('resume');
    }
  };

  // Pause Reason Select
  const handleSelectPauseReason = (reason: PauseReason) => {
    soundManager.playClick();
    setSelectedPauseReason(reason);
    triggerCompanionEvent('pause', reason);
  };

  // Save Config
  const handleSaveConfig = () => {
    soundManager.playClick();
    const updated: PomodoroConfig = {
      ...config,
      focusMinutes: editFocus,
      breakMinutes: editBreak,
      totalCycles: editCycles,
    };
    onUpdateConfig(updated);
    setShowConfigDrawer(false);
    if (timerState === 'IDLE') {
      const s = (isBreakMode ? editBreak : editFocus) * 60;
      setDurationSeconds(s);
      setRemainingSeconds(s);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progressPercent =
    durationSeconds > 0
      ? Math.max(0, Math.min(100, Math.round(((durationSeconds - remainingSeconds) / durationSeconds) * 100)))
      : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-5 pb-24 space-y-5">
      {/* Top task bar */}
      <div className="podo-card flex items-center justify-between px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF6B4A] animate-pulse" />
          <span className="text-xs font-black text-[#A39E99] uppercase tracking-widest">
            Task: <span className="text-[#1C1917]">{config.goal || 'General Focus'}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-[#FFF0ED] text-[#D94430] border border-[#FFD4CA] px-3 py-1 rounded-xl text-xs font-black">
            Cycle {currentCycle}/{config.totalCycles}
          </span>
          <button
            onClick={() => setShowConfigDrawer(!showConfigDrawer)}
            className="w-8 h-8 rounded-xl bg-[#F7F5F2] hover:bg-[#FFF0ED] text-[#A39E99] hover:text-[#D94430] border border-[#E8E4DF] flex items-center justify-center cursor-pointer transition-colors"
            title="Adjust intervals"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Settings Accordion */}
      <AnimatePresence>
        {showConfigDrawer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="podo-card p-5 space-y-4 overflow-hidden"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E4DF]">
              <h3 className="font-black text-sm text-[#1C1917]">Adjust Intervals</h3>
              <span className="text-[11px] text-[#A39E99] font-bold">Changes apply on save</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Focus (min)', value: editFocus, set: setEditFocus, min: 5, max: 90, color: 'text-[#FF6B4A]' },
                { label: 'Break (min)', value: editBreak, set: setEditBreak, min: 1, max: 30, color: 'text-[#38BDF8]' },
                { label: 'Cycles',      value: editCycles, set: setEditCycles, min: 1, max: 12, color: 'text-[#1C1917]' },
              ].map(f => (
                <div key={f.label}>
                  <label className="block text-[10px] font-black text-[#A39E99] uppercase tracking-wider mb-1.5">{f.label}</label>
                  <input
                    type="number" min={f.min} max={f.max} value={f.value}
                    onChange={e => f.set(Math.max(f.min, parseInt(e.target.value) || f.min))}
                    className={`podo-input text-center text-lg font-black ${f.color}`}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowConfigDrawer(false)} className="duo-btn duo-btn-ghost px-4 py-2 text-xs">Cancel</button>
              <button onClick={handleSaveConfig} className="duo-btn duo-btn-coral px-5 py-2 text-xs">Save</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Timer stage */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className={`lg:col-span-7 flex flex-col items-center justify-between p-6 sm:p-8 min-h-[460px] rounded-[20px] border ${
            isBreakMode ? 'podo-card-sky'
            : timerState === 'PAUSED' ? 'bg-white border-[#FDE68A]'
            : 'podo-card-coral'
          }`}
        >
          {/* Status pill */}
          <div className="w-full flex items-center justify-between">
            <span className={`px-3.5 py-1.5 rounded-full text-[11px] font-black tracking-widest uppercase ${
              isBreakMode ? 'bg-[#E0F2FE] text-[#0369A1]' : 'bg-[#FF6B4A] text-white'
            }`}>
              {isBreakMode ? 'Recovery Break' : 'Focus Block'}
            </span>
            <span className="text-[11px] font-black text-[#A39E99] bg-[#F0EDE9] px-3 py-1 rounded-full">
              {timerState}
            </span>
          </div>

          {/* Mascot */}
          <div className={`${
            isBreakMode ? 'mascot-glow-sky' : timerState === 'FOCUSING' ? 'mascot-glow' : ''
          } w-36 h-36 sm:w-40 sm:h-40 bg-[#FFF8EE] rounded-full flex items-center justify-center border-2 border-white shadow-md transition-all duration-500`}>
            <Mascot emotion={getMascotEmotion()} size="lg" interactive />
          </div>

          {/* Countdown */}
          <div className="text-center space-y-4">
            <h2 className="text-[4.5rem] sm:text-[5.5rem] font-black leading-none text-[#1C1917] tabular-nums tracking-tighter" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatTime(remainingSeconds)}
            </h2>
            <div className="podo-progress w-52 sm:w-64 mx-auto">
              <div
                className={isBreakMode ? 'podo-progress-fill-sky' : 'podo-progress-fill'}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Controls */}
          <div className="w-full max-w-sm flex items-center gap-2.5">
            {timerState === 'IDLE' && (
              <button onClick={handleStart} className="duo-btn duo-btn-coral flex-1 py-3.5 gap-2">
                <Play className="w-4 h-4 fill-white" /> Start {isBreakMode ? 'Break' : 'Focus'}
              </button>
            )}
            {(timerState === 'FOCUSING' || timerState === 'BREAK') && (
              <button onClick={handlePause} className="duo-btn duo-btn-coral flex-1 py-3.5 gap-2">
                <Pause className="w-4 h-4 fill-white" /> Pause
              </button>
            )}
            {timerState === 'PAUSED' && (
              <button onClick={handleResume} className="duo-btn duo-btn-coral flex-1 py-3.5 gap-2">
                <Play className="w-4 h-4 fill-white" /> Resume
              </button>
            )}
            {timerState === 'COMPLETED' && (
              <button onClick={() => { soundManager.playClick(); setCurrentCycle(1); setIsBreakMode(false); handleStart(); }} className="duo-btn duo-btn-coral flex-1 py-3.5 gap-2">
                <Sparkles className="w-4 h-4" /> New Session
              </button>
            )}
            {timerState !== 'IDLE' && timerState !== 'COMPLETED' && (
              <>
                <button onClick={handleReset}       className="duo-btn duo-btn-white w-12 h-12" title="Reset"><RotateCcw  className="w-4 h-4 text-[#6B6560]" /></button>
                <button onClick={handleSkipToBreak} className="duo-btn duo-btn-white w-12 h-12" title="Skip"> <SkipForward className="w-4 h-4 text-[#6B6560]" /></button>
              </>
            )}
          </div>
        </motion.div>

        {/* Companion panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`p-5 rounded-[20px] border space-y-4 transition-all ${
            timerState === 'PAUSED' ? 'bg-[#FFFBEB] border-[#FDE68A]'
            : isBreakMode ? 'podo-card-sky'
            : 'podo-card-coral'
          }`}>
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#E8E4DF] flex items-center justify-center overflow-visible">
                  <div style={{ width: 34, height: 34 }}>
                    <Mascot emotion={getMascotEmotion()} size="sm" interactive={false} />
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#A39E99]">Podo Companion</p>
                  <p className="text-sm font-black text-[#1C1917]">
                    {timerState === 'PAUSED' ? 'Pause Reflection' : isBreakMode ? 'Mindful Recovery' : 'Focus Coach'}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-black bg-white border border-[#E8E4DF] text-[#A39E99] px-2.5 py-1 rounded-full uppercase tracking-wider">
                {companion.tone}
              </span>
            </div>

            {/* Message */}
            <div className="bg-white/70 rounded-[14px] p-4 border border-white/80">
              <p className="text-sm font-bold text-[#1C1917] leading-relaxed">"{companion.message}"</p>
            </div>

            {/* Pause chips */}
            {timerState === 'PAUSED' && (
              <div className="space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#A39E99]">What caused this pause?</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'distracted' as PauseReason, label: 'Distracted',   icon: <Shuffle      className="w-3.5 h-3.5" /> },
                    { id: 'tired'      as PauseReason, label: 'Tired',         icon: <Moon         className="w-3.5 h-3.5" /> },
                    { id: 'overwhelmed' as PauseReason, label: 'Overwhelmed', icon: <AlertCircle  className="w-3.5 h-3.5" /> },
                    { id: 'need_break' as PauseReason, label: 'Need a break', icon: <Coffee       className="w-3.5 h-3.5" /> },
                  ].map(chip => (
                    <button key={chip.id} onClick={() => handleSelectPauseReason(chip.id)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-[12px] text-xs font-black border transition-all cursor-pointer ${
                        selectedPauseReason === chip.id
                          ? 'bg-[#FFF0ED] border-[#FF6B4A] text-[#D94430]'
                          : 'bg-white border-[#E8E4DF] text-[#6B6560] hover:border-[#FFD4CA]'
                      }`}>
                      {chip.icon} {chip.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 pt-1 border-t border-[#E8E4DF]">
                  <button onClick={() => setIsBreathingReset(true)} className="duo-btn duo-btn-white flex-1 py-2 text-xs gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-[#FF6B4A]" /> Breathe
                  </button>
                  <button onClick={onNavigateToChat} className="duo-btn duo-btn-white flex-1 py-2 text-xs gap-1.5">
                    <MessageSquareText className="w-3.5 h-3.5 text-[#FF6B4A]" /> Chat
                  </button>
                </div>
              </div>
            )}

            {/* Break tips */}
            {isBreakMode && (
              <div className="space-y-2 text-xs font-semibold text-[#6B6560]">
                <div className="flex items-center gap-2.5 bg-white/60 p-3 rounded-xl">
                  <Eye className="w-3.5 h-3.5 text-[#FF6B4A] shrink-0" />
                  20-20-20: look 20 ft away for 20 sec.
                </div>
                <div className="flex items-center gap-2.5 bg-white/60 p-3 rounded-xl">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF6B4A] shrink-0" />
                  Drink water & roll your shoulders.
                </div>
              </div>
            )}
          </div>

          {/* Breathing card */}
          <AnimatePresence>
            {isBreathingReset && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                className="podo-card-coral p-5 text-center space-y-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black text-[#D94430] uppercase tracking-widest">Breathing Reset</p>
                  <button onClick={() => setIsBreathingReset(false)} className="text-xs font-black text-[#A39E99] hover:text-[#1C1917] cursor-pointer">Done</button>
                </div>
                <div className="flex items-center justify-center py-2">
                  <motion.div
                    animate={breathPhase === 'Inhale' ? { scale: [1, 1.3] } : breathPhase === 'Hold' ? { scale: 1.3 } : { scale: [1.3, 1] }}
                    transition={{ duration: 4, ease: 'easeInOut' }}
                    className="w-24 h-24 rounded-full bg-[#FF6B4A] flex items-center justify-center text-white font-black text-sm shadow-lg"
                  >
                    {breathPhase}
                  </motion.div>
                </div>
                <p className="text-xs font-bold text-[#A39E99]">{breathSeconds}s remaining · breathe through your nose</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer nav */}
          <div className="flex items-center justify-between px-1 text-xs font-black text-[#A39E99]">
            <button onClick={() => { soundManager.playClick(); onNavigateToSurvey(); }} className="hover:text-[#1C1917] cursor-pointer flex items-center gap-1 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Retake Check-in
            </button>
            <button onClick={() => { soundManager.playClick(); onNavigateToChat(); }} className="text-[#FF6B4A] hover:opacity-70 cursor-pointer flex items-center gap-1 transition-opacity">
              Podo Chat <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
