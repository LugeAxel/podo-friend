import React from 'react';
import { PageType, UserStats } from '../types';
import { soundManager } from '../utils/audio';
import { Mascot } from './Mascot';
import { ClipboardCheck, Timer, MessageSquareText, Volume2, VolumeX, Flame, Zap } from 'lucide-react';

interface NavbarProps {
  currentPage: PageType;
  onPageChange: (page: PageType) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  stats: UserStats;
  isSessionActive: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage, onPageChange, soundEnabled, onToggleSound, stats, isSessionActive,
}) => {
  const tabs: { id: PageType; label: string; icon: React.ReactNode; dot?: boolean }[] = [
    { id: 'survey', label: 'Check-in',   icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'focus',  label: 'Focus Room', icon: <Timer className="w-4 h-4" />, dot: isSessionActive },
    { id: 'chat',   label: 'Podo Chat',  icon: <MessageSquareText className="w-4 h-4" /> },
  ];

  const go = (p: PageType) => { soundManager.playClick(); onPageChange(p); };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E8E4DF]">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">

        {/* Brand */}
        <button onClick={() => go('survey')} className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-[11px] bg-[#FFF8EE] border border-[#FFD4A3] flex items-center justify-center group-hover:scale-105 transition-transform duration-200 overflow-visible">
            <div style={{ width: 32, height: 32 }}>
              <Mascot emotion="happy" size="sm" interactive={false} />
            </div>
          </div>
          <div className="hidden sm:block leading-none">
            <span className="text-[1.15rem] font-black text-[#1C1917] tracking-tight">Podo</span>
            <span className="text-[1.15rem] font-black text-[#FF6B4A] tracking-tight">Friend</span>
            <p className="text-[9px] font-black text-[#A39E99] uppercase tracking-widest mt-0.5">Focus & Wellbeing</p>
          </div>
        </button>

        {/* Nav tabs */}
        <nav className="flex items-center bg-[#F0EDE9] rounded-[14px] p-1 gap-0.5">
          {tabs.map(tab => {
            const active = currentPage === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => go(tab.id)}
                className={`
                  relative px-3.5 py-2 rounded-[10px] text-xs font-black flex items-center gap-1.5
                  transition-all duration-150 cursor-pointer
                  ${active
                    ? 'bg-white text-[#FF6B4A] shadow-sm'
                    : 'text-[#6B6560] hover:text-[#1C1917] hover:bg-white/50'
                  }
                `}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.dot && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#FF6B4A] border-2 border-white animate-pulse" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2 shrink-0">
          {/* XP */}
          <div className="hidden sm:flex badge-shine items-center gap-1 bg-[#FFFBEB] text-[#92600A] border border-[#FDE68A] px-3 py-1.5 rounded-xl text-xs font-black">
            <Zap className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            <span>{stats.xp}</span>
          </div>

          {/* Streak */}
          <div className="flex badge-shine items-center gap-1 bg-[#FFF0ED] text-[#D94430] border border-[#FFD4CA] px-3 py-1.5 rounded-xl text-xs font-black">
            <Flame className="w-3.5 h-3.5 fill-[#FF6B4A] text-[#FF6B4A]" />
            <span>{stats.currentStreak || 1}d</span>
          </div>

          {/* Sound */}
          <button
            onClick={() => { onToggleSound(); soundManager.playClick(); }}
            title={soundEnabled ? 'Mute' : 'Unmute'}
            className="w-9 h-9 rounded-xl bg-[#F7F5F2] hover:bg-[#EDEBE8] border border-[#E8E4DF] flex items-center justify-center cursor-pointer transition-colors"
          >
            {soundEnabled
              ? <Volume2 className="w-4 h-4 text-[#FF6B4A]" />
              : <VolumeX  className="w-4 h-4 text-[#A39E99]" />
            }
          </button>
        </div>

      </div>
    </header>
  );
};
