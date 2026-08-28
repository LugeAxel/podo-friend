import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { ChatMessage, MoodType, MascotEmotion } from '../types';
import { Mascot } from './Mascot';
import { soundManager } from '../utils/audio';
import {
  Send,
  Sparkles,
  PhoneCall,
  Wind,
  Target,
  Clock,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

interface PodoChatProps {
  initialMood: MoodType;
  lastSessionMinutes?: number;
  onNavigateToFocus: () => void;
  onNavigateToSurvey: () => void;
}

export const PodoChat: React.FC<PodoChatProps> = ({
  initialMood,
  lastSessionMinutes = 25,
  onNavigateToFocus,
  onNavigateToSurvey,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Hello! I'm **Podo**, your focus and wellbeing companion.

I see you checked in with a **${initialMood}** energy level today. Whether you're feeling stuck, experiencing study anxiety, or just want to organize your thoughts before jumping in, I'm here to listen and help you take things one calm step at a time.

How is your focus and energy feeling right now?`,
      timestamp: new Date(),
      mascotEmotion: initialMood === 'tired' ? 'tired' : initialMood === 'overwhelmed' ? 'concerned' : 'happy',
      suggestedActions: [
        'I feel overwhelmed by my study load',
        'I keep getting distracted',
        'Help me start a short 15m focus session',
        'Guide me through a 2-minute breathing reset',
      ],
    },
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState<MascotEmotion>(
    initialMood === 'tired' ? 'tired' : initialMood === 'overwhelmed' ? 'concerned' : 'happy'
  );
  const [showCrisisModal, setShowCrisisModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const content = textToSend || inputMessage.trim();
    if (!content || isLoading) return;

    soundManager.playClick();

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInputMessage('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          history: newHistory.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            content: m.content,
          })),
          context: {
            recentMood: initialMood,
            lastSessionMinutes,
            lastSessionState: 'active',
          },
        }),
      });

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.reply || 'Take a gentle breath. We can take this one small step at a time.',
        timestamp: new Date(),
        mascotEmotion: data.mascotEmotion || 'encouraging',
        suggestedActions: data.suggestedActions || ['Start 15m focus block', 'Deep breath reset'],
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setCurrentEmotion(data.mascotEmotion || 'encouraging');
    } catch (err) {
      console.error('Chat error:', err);
      const fallbackMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content:
          "I hear you. When things feel difficult or noisy, stepping back for just 2 minutes helps clear the fog. What is one tiny thing on your desk you can tackle next?",
        timestamp: new Date(),
        mascotEmotion: 'encouraging',
        suggestedActions: ['Start 15m focus block', 'Retake check-in'],
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePillClick = (pillText: string) => {
    if (pillText.includes('Start 15m') || pillText.includes('Start focus')) {
      onNavigateToFocus();
    } else {
      handleSendMessage(pillText);
    }
  };

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto px-4 sm:px-8 pt-4">
      {/* Top Header Card (Rule of 8: padding 24px) */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-gray-200 border-b-[5px] border-b-gray-300 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF0ED] border-2 border-[#FFD1C7] flex items-center justify-center shadow-2xs">
            <Mascot emotion={currentEmotion} size="sm" interactive={false} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-gray-900">Podo Wellbeing Chat</h1>
              <span className="bg-[#FFF0ED] text-[#D43818] border border-[#FFD1C7] text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                AI Companion
              </span>
            </div>
            <p className="text-xs font-bold text-gray-500 mt-0.5">
              Empathetic reflection, study anxiety support & task de-escalation.
            </p>
          </div>
        </div>

        {/* Crisis Hotline Helper */}
        <button
          onClick={() => setShowCrisisModal(true)}
          className="p-2.5 rounded-xl bg-gray-50 hover:bg-[#FFF0ED] text-gray-500 hover:text-[#D43818] border border-gray-200 hover:border-[#FFD1C7] text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          title="Crisis Support Resources"
        >
          <PhoneCall className="w-4 h-4 text-[#FF6B4A]" />
          <span className="hidden sm:inline">Crisis Resources</span>
        </button>
      </div>

      {/* Main Chat Conversation Container */}
      <div className="bg-white rounded-3xl border-2 border-gray-200 border-b-[6px] border-b-gray-300 shadow-xs flex flex-col h-[560px] overflow-hidden">
        {/* Messages List Area (Rule of 8: padding 24px, gap 16px) */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-[#FAF8F5]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-10 h-10 rounded-2xl bg-white border-2 border-gray-200 flex items-center justify-center shrink-0 shadow-2xs mt-1">
                    <Mascot emotion={msg.mascotEmotion || 'happy'} size="sm" interactive={false} />
                  </div>
                )}

                <div
                  className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-5 py-3.5 text-sm ${
                    isUser
                      ? 'bg-[#FF6B4A] text-white font-bold border-2 border-[#D43818] border-b-4 shadow-2xs'
                      : 'bg-white text-gray-800 font-bold border-2 border-gray-200 border-b-4 border-b-gray-300 shadow-2xs'
                  }`}
                >
                  <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-strong:font-black">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>

                  {/* Assistant Suggested Action Pills */}
                  {!isUser && msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="mt-3.5 pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                      {msg.suggestedActions.map((pill, idx) => (
                        <button
                          key={idx}
                          onClick={() => handlePillClick(pill)}
                          className="text-xs font-black px-3 py-1.5 bg-[#FFF0ED] hover:bg-[#FFE0D9] text-[#D43818] rounded-xl border border-[#FFD1C7] transition-all cursor-pointer shadow-2xs active:scale-95"
                        >
                          {pill}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 items-center">
              <div className="w-10 h-10 rounded-2xl bg-white border-2 border-gray-200 flex items-center justify-center shrink-0">
                <Mascot emotion="focused" size="sm" interactive={false} />
              </div>
              <div className="bg-white rounded-2xl px-4 py-3 border-2 border-gray-200 text-xs font-black text-gray-500 flex items-center gap-2 shadow-2xs">
                <Sparkles className="w-4 h-4 text-[#FF6B4A] animate-spin" />
                <span>Podo is reflecting...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar (Rule of 8: padding 16px/24px) */}
        <div className="p-4 sm:p-6 bg-white border-t-2 border-gray-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Tell Podo what feels heavy or challenging right now..."
              className="flex-1 px-4 py-3.5 rounded-2xl bg-[#F8FAFC] border-2 border-gray-200 focus:border-[#FF6B4A] focus:bg-white focus:outline-none font-bold text-sm text-gray-900 transition-colors"
            />

            <button
              type="submit"
              disabled={!inputMessage.trim() || isLoading}
              className="duo-btn-coral px-5 py-3.5 rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Send className="w-4 h-4 fill-white" />
              <span className="hidden sm:inline text-xs font-black uppercase">Send</span>
            </button>
          </form>
        </div>
      </div>

      {/* Safety & Crisis Modal */}
      {showCrisisModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border-2 border-gray-200 border-b-[6px] border-b-gray-300 shadow-xl space-y-4"
          >
            <div className="flex items-center gap-3 text-[#EF4444]">
              <PhoneCall className="w-6 h-6" />
              <h3 className="text-lg font-black text-gray-900">Wellbeing & Crisis Resources</h3>
            </div>

            <p className="text-xs font-bold text-gray-600 leading-relaxed">
              Podo is an empathetic AI companion for study pacing and focus coaching, but cannot provide clinical medical or crisis intervention. If you are in distress, please reach out to trusted professionals:
            </p>

            <div className="space-y-2.5 text-xs font-extrabold text-gray-800">
              <div className="bg-[#FAF8F5] p-3.5 rounded-2xl border border-gray-200">
                <div className="text-gray-500 font-bold uppercase text-[10px]">US & Canada</div>
                <div className="text-sm font-black text-gray-900">Call or Text 988 (Suicide & Crisis Lifeline)</div>
              </div>

              <div className="bg-[#FAF8F5] p-3.5 rounded-2xl border border-gray-200">
                <div className="text-gray-500 font-bold uppercase text-[10px]">United Kingdom</div>
                <div className="text-sm font-black text-gray-900">Call 111 (NHS Mental Health)</div>
              </div>

              <div className="bg-[#FAF8F5] p-3.5 rounded-2xl border border-gray-200">
                <div className="text-gray-500 font-bold uppercase text-[10px]">International</div>
                <div className="text-sm font-black text-gray-900">Visit findahelpline.com for local 24/7 hotlines</div>
              </div>
            </div>

            <button
              onClick={() => setShowCrisisModal(false)}
              className="w-full duo-btn-coral py-3 rounded-2xl text-xs font-black uppercase tracking-wider cursor-pointer mt-2"
            >
              Close and return
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};
