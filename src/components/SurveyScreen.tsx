import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { MoodType, PomodoroConfig, MascotEmotion } from '../types';
import { Mascot } from './Mascot';
import { soundManager } from '../utils/audio';
import {
  Zap, Smile, Moon, AlertCircle, Shuffle,
  Target, Sparkles, ArrowRight, RefreshCw,
  MessageSquareText, Clock,
} from 'lucide-react';

interface SurveyScreenProps {
  initialMood?: MoodType;
  onStartSession: (config: PomodoroConfig, mood: MoodType) => void;
  onNavigateToChat: () => void;
}

const MOODS: { id: MoodType; label: string; desc: string; icon: React.ReactNode; emotion: MascotEmotion }[] = [
  { id: 'energetic',   label: 'Energetic',   desc: 'High clarity & drive',    icon: <Zap         className="w-4 h-4" />, emotion: 'happy'     },
  { id: 'okay',        label: 'Balanced',     desc: 'Steady & grounded',       icon: <Smile       className="w-4 h-4" />, emotion: 'happy'     },
  { id: 'tired',       label: 'Tired',        desc: 'Low energy, gentle pace', icon: <Moon        className="w-4 h-4" />, emotion: 'tired'     },
  { id: 'overwhelmed', label: 'Overwhelmed',  desc: 'Bite-sized blocks',       icon: <AlertCircle className="w-4 h-4" />, emotion: 'concerned' },
  { id: 'distracted',  label: 'Distracted',   desc: 'Short focus anchors',     icon: <Shuffle     className="w-4 h-4" />, emotion: 'focused'   },
];

const DURATIONS = [
  { minutes: 15, label: '15 min', sub: 'Quick sprint'     },
  { minutes: 25, label: '25 min', sub: 'Classic focus'    },
  { minutes: 45, label: '45 min', sub: 'Deep work'        },
  { minutes: 60, label: '1 hour', sub: 'Extended block'   },
];

const GOAL_TAGS = ['Reading & Notes', 'Problem Set', 'Exam Practice', 'Essay Writing'];

export const SurveyScreen: React.FC<SurveyScreenProps> = ({
  initialMood = 'okay',
  onStartSession,
  onNavigateToChat,
}) => {
  const [selectedMood,      setSelectedMood]      = useState<MoodType>(initialMood);
  const [usualMinutes,      setUsualMinutes]      = useState<number>(25);
  const [goal,              setGoal]              = useState<string>('General Study');
  const [isLoadingRec,      setIsLoadingRec]      = useState(false);
  const [mascotEmotion,     setMascotEmotion]     = useState<MascotEmotion>('happy');
  const [companionMsg,      setCompanionMsg]      = useState<string>("Let's build a comfortable, steady pace for today.");
  const [reasoning,         setReasoning]         = useState<string>('Balanced for your energy level.');
  const [recommendedConfig, setRecommendedConfig] = useState<PomodoroConfig>({
    focusMinutes: 25, breakMinutes: 5, totalCycles: 3, currentCycle: 1, goal: 'General Study',
  });

  const fetchRec = async (mood: MoodType, mins: number, g: string) => {
    setIsLoadingRec(true);
    try {
      const res  = await fetch('/api/ai/recommend-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood, usualStudyMinutes: mins, goal: g }),
      });
      const data = await res.json();
      setRecommendedConfig({
        focusMinutes: data.recommendedFocusMinutes ?? (mood === 'tired' || mood === 'overwhelmed' ? 15 : mins),
        breakMinutes: data.recommendedBreakMinutes ?? 5,
        totalCycles:  data.totalCycles ?? (mood === 'tired' ? 2 : 3),
        currentCycle: 1,
        goal: g || 'General Study',
      });
      setCompanionMsg(data.companionMessage  ?? "Ready whenever you are!");
      setMascotEmotion(data.mascotEmotion   ?? (mood === 'tired' ? 'tired' : mood === 'overwhelmed' ? 'concerned' : 'happy'));
      setReasoning(data.reasoning           ?? 'Calibrated for your energy.');
    } catch { /* fallback already set */ } finally {
      setIsLoadingRec(false);
    }
  };

  useEffect(() => { fetchRec(selectedMood, usualMinutes, goal); }, [selectedMood, usualMinutes]);

  const selectMood = (mood: MoodType, emotion: MascotEmotion) => {
    soundManager.playClick();
    setSelectedMood(mood);
    setMascotEmotion(emotion);
  };

  const handleStart = () => {
    soundManager.playClick();
    onStartSession({ ...recommendedConfig, goal }, selectedMood);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-6 pb-24 space-y-5">

      {/* ── Hero banner ──────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="podo-card p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6"
      >
        <div className="flex-1 space-y-2 text-center md:text-left">
          <span className="inline-block text-[10px] font-black uppercase tracking-widest text-[#FF6B4A] bg-[#FFF0ED] px-3 py-1 rounded-full">
            Daily Check-in
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1C1917] leading-tight">
            How's your energy<br className="hidden sm:block" />
            <span className="text-[#FF6B4A]"> right now?</span>
          </h1>
          <p className="text-sm font-semibold text-[#6B6560] max-w-md leading-relaxed">
            Podo tailors your focus blocks and recovery breaks to match how you actually feel.
          </p>
        </div>
        <div className="shrink-0">
          <div className="mascot-glow w-28 h-28 bg-[#FFF8EE] rounded-full flex items-center justify-center border-2 border-[#FFE4B5]">
            <Mascot emotion={mascotEmotion} size="md" interactive showSpeechBubble speechText="How are you?" />
          </div>
        </div>
      </motion.div>

      {/* ── Main grid ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* Left: questions */}
        <div className="lg:col-span-7 space-y-5">

          {/* Q1: Mood */}
          <section className="podo-card p-5 space-y-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#A39E99]">
              1 — Current energy & mindset
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {MOODS.map(m => {
                const active = selectedMood === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => selectMood(m.id, m.emotion)}
                    className={`
                      p-3.5 rounded-[14px] text-left transition-all duration-150 cursor-pointer
                      flex flex-col gap-2 border
                      ${active
                        ? 'bg-[#FFF0ED] border-[#FF6B4A] text-[#D94430] shadow-sm'
                        : 'bg-white border-[#E8E4DF] text-[#6B6560] hover:border-[#FFD4CA] hover:bg-[#FFF9F7]'
                      }
                    `}
                  >
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${active ? 'bg-[#FF6B4A] text-white' : 'bg-[#F0EDE9] text-[#A39E99]'}`}>
                      {m.icon}
                    </span>
                    <div>
                      <div className="text-[13px] font-black text-[#1C1917]">{m.label}</div>
                      <div className="text-[10px] font-bold text-[#A39E99] leading-tight mt-0.5">{m.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Q2: Duration */}
          <section className="podo-card p-5 space-y-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#A39E99]">
              2 — Target session length
            </p>
            <div className="grid grid-cols-4 gap-2">
              {DURATIONS.map(d => {
                const active = usualMinutes === d.minutes;
                return (
                  <button
                    key={d.minutes}
                    onClick={() => { soundManager.playClick(); setUsualMinutes(d.minutes); }}
                    className={`
                      py-3 rounded-[14px] text-center transition-all duration-150 cursor-pointer border
                      ${active
                        ? 'bg-[#FFF0ED] border-[#FF6B4A] text-[#D94430]'
                        : 'bg-white border-[#E8E4DF] text-[#6B6560] hover:border-[#FFD4CA]'
                      }
                    `}
                  >
                    <div className="text-sm font-black text-[#1C1917]">{d.label}</div>
                    <div className="text-[10px] font-bold text-[#A39E99] mt-0.5">{d.sub}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Q3: Goal */}
          <section className="podo-card p-5 space-y-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#A39E99] flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[#FF6B4A]" />
              3 — Focus task or subject
            </p>
            <input
              type="text"
              value={goal}
              onChange={e => setGoal(e.target.value)}
              placeholder="e.g. Chapter 4, Problem Set, Essay Draft…"
              className="podo-input"
            />
            <div className="flex flex-wrap gap-2">
              {GOAL_TAGS.map(tag => (
                <button
                  key={tag}
                  onClick={() => { soundManager.playClick(); setGoal(tag); }}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-black bg-[#F0EDE9] text-[#6B6560] hover:bg-[#FFF0ED] hover:text-[#D94430] border border-transparent hover:border-[#FFD4CA] transition-all cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right: plan + launch */}
        <div className="lg:col-span-5">
          <div className="podo-card-coral p-6 space-y-4 sticky top-24">

            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FF6B4A] text-white flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#FF6B4A]">AI Podo Plan</p>
                  <p className="text-sm font-black text-[#1C1917]">Your session</p>
                </div>
              </div>
              <button
                onClick={() => fetchRec(selectedMood, usualMinutes, goal)}
                disabled={isLoadingRec}
                className="w-8 h-8 rounded-xl bg-[#FFF0ED] hover:bg-white border border-[#FFD4CA] text-[#FF6B4A] flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRec ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Companion message */}
            <div className="bg-[#FFF8F5] rounded-[14px] p-4 border border-[#FFE4DC]">
              <p className="text-sm font-bold text-[#1C1917] leading-relaxed">"{companionMsg}"</p>
              <div className="flex items-center gap-1.5 mt-2.5 pt-2.5 border-t border-[#FFE4DC]">
                <Clock className="w-3 h-3 text-[#FF6B4A] shrink-0" />
                <p className="text-[11px] font-bold text-[#A39E99]">{reasoning}</p>
              </div>
            </div>

            {/* 3 metric chips */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Focus',  value: `${recommendedConfig.focusMinutes}m`,  color: 'text-[#FF6B4A]' },
                { label: 'Break',  value: `${recommendedConfig.breakMinutes}m`,  color: 'text-[#38BDF8]' },
                { label: 'Cycles', value: `${recommendedConfig.totalCycles}×`,   color: 'text-[#1C1917]' },
              ].map(chip => (
                <div key={chip.label} className="bg-white rounded-[12px] p-3 text-center border border-[#F0EDE9]">
                  <p className="text-[9px] font-black uppercase tracking-wider text-[#A39E99]">{chip.label}</p>
                  <p className={`text-xl font-black mt-0.5 ${chip.color}`}>{chip.value}</p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <button
              onClick={handleStart}
              className="duo-btn duo-btn-coral w-full py-3.5 text-sm font-black uppercase tracking-wide gap-2"
            >
              Start Focus Room <ArrowRight className="w-4 h-4" />
            </button>

            {/* Secondary link */}
            <div className="text-center">
              <button
                onClick={() => { soundManager.playClick(); onNavigateToChat(); }}
                className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#A39E99] hover:text-[#FF6B4A] cursor-pointer transition-colors"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                Need a breather? Chat with Podo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
