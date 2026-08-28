import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MascotEmotion } from '../types';
import { soundManager } from '../utils/audio';

interface MascotProps {
  emotion?: MascotEmotion;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSpeechBubble?: boolean;
  speechText?: string;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
}

// ─── Podo Mascot Design System ────────────────────────────────────────────────
//
//  Color palette — one warm amber family:
//    Body (main)   #F5A623   warm amber
//    Body shadow   #D4881A   deeper amber
//    Body light    #FFCF6E   highlight
//    Outline       #1A0E00   very dark brown (not pure black)
//    Face cream    #FFF5E0   inner face oval
//    Cheeks        #FF8C69   coral blush
//    Eyes / mouth  #1A0E00   same dark outline
//    Mouth fill    #FF6B4A   brand coral
//    Accent white  #FFFFFF
//
//  ViewBox: 0 0 120 120  (head only, centered at 60,60)
// ──────────────────────────────────────────────────────────────────────────────

const SIZES = { sm: 48, md: 88, lg: 132, xl: 176 };

const POKE_QUOTES = [
  'One step at a time!',
  'Stay hydrated 💧',
  'You got this!',
  'Focus mode: ON 🎯',
  'Breathe. Then go.',
  "You're crushing it!",
];

export const Mascot: React.FC<MascotProps> = ({
  emotion = 'happy',
  size = 'md',
  showSpeechBubble = false,
  speechText,
  className = '',
  onClick,
  interactive = true,
}) => {
  const [isPoked, setIsPoked] = useState(false);
  const [pokeQuote, setPokeQuote] = useState<string | null>(null);
  const [blink, setBlink] = useState(false);
  const blinkRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Natural blink cycle on open-eye emotions
  useEffect(() => {
    const canBlink = ['happy', 'encouraging', 'focused', 'celebrating'].includes(emotion);

    const stop = () => {
      if (blinkRef.current) clearTimeout(blinkRef.current);
      setBlink(false);
    };

    if (!canBlink) { stop(); return stop; }

    const loop = () => {
      const wait = 2800 + Math.random() * 3200;
      blinkRef.current = setTimeout(() => {
        setBlink(true);
        blinkRef.current = setTimeout(() => { setBlink(false); loop(); }, 120);
      }, wait);
    };
    loop();
    return stop;
  }, [emotion]);

  const px = SIZES[size];

  const handleClick = () => {
    if (!interactive) return;
    soundManager.playClick();
    setIsPoked(true);
    setPokeQuote(POKE_QUOTES[Math.floor(Math.random() * POKE_QUOTES.length)]);
    setTimeout(() => setIsPoked(false), 650);
    setTimeout(() => setPokeQuote(null), 3000);
    onClick?.();
  };

  // ── Per-emotion idle body animation ─────────────────────────────────────────
  const bodyAnim = (() => {
    if (isPoked) return {
      scale: [1, 1.15, 0.93, 1.06, 1],
      rotate: [0, -7, 7, -2, 0],
      transition: { duration: 0.5, ease: 'easeOut' as const },
    };
    switch (emotion) {
      case 'tired':
      case 'relaxed':
        return { y: [0, 6, 0], rotate: [0, -1.5, 0], transition: { repeat: Infinity, duration: 4, ease: 'easeInOut' as const } };
      case 'concerned':
        return { y: [0, 2, 0], x: [0, -1.5, 1.5, 0], transition: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' as const } };
      case 'celebrating':
        return { y: [0, -9, 0], scale: [1, 1.06, 1], rotate: [0, 4, -4, 0], transition: { repeat: Infinity, duration: 0.9, ease: 'easeInOut' as const } };
      case 'focused':
        return { y: [0, -2, 0], transition: { repeat: Infinity, duration: 2, ease: 'easeInOut' as const } };
      default:
        return { y: [0, -5, 0], transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' as const } };
    }
  })();

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>

      {/* ── Speech Bubble ─────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {((showSpeechBubble && speechText) || pokeQuote) && (
          <motion.div
            key="bubble"
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 340, damping: 24 }}
            className="absolute -top-12 z-30 max-w-[200px] whitespace-nowrap bg-white border-2 border-gray-200 text-gray-800 text-[11px] font-black px-3.5 py-2 rounded-2xl shadow-lg text-center pointer-events-none"
            style={{ borderBottomWidth: 3, borderBottomColor: '#e5e7eb' }}
          >
            {pokeQuote || speechText}
            <span className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r-2 border-b-2 border-gray-200 rotate-45 block" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Mascot SVG ────────────────────────────────────────────────────────── */}
      <motion.div
        animate={bodyAnim}
        onClick={handleClick}
        style={{ width: px, height: px, cursor: interactive ? 'pointer' : 'default' }}
        whileHover={interactive ? { scale: 1.07, transition: { duration: 0.18 } } : undefined}
        whileTap={interactive ? { scale: 0.93 } : undefined}
      >
        {/*
          ViewBox 0 0 120 120
          Head centered at cx=60 cy=58
          ─────────────────────────────────────────────────────────────
          Palette (one warm amber family):
            #F5A623  main amber body
            #D4881A  shadow / depth
            #FFCF6E  highlight
            #FFF3D6  face inner oval
            #FFB347  ear / side
            #FF6B4A  mouth fill (brand coral)
            #1A0E00  outline / features
            #FF9580  cheek blush
        */}
        <svg viewBox="0 0 120 120" width="100%" height="100%" overflow="visible">
          <defs>
            <radialGradient id={`pg-body-${size}`} cx="40%" cy="30%" r="65%">
              <stop offset="0%"   stopColor="#FFCF6E" />
              <stop offset="55%"  stopColor="#F5A623" />
              <stop offset="100%" stopColor="#D4881A" />
            </radialGradient>
            <radialGradient id={`pg-face-${size}`} cx="45%" cy="38%" r="60%">
              <stop offset="0%"   stopColor="#FFFBF0" />
              <stop offset="100%" stopColor="#FFF3D6" />
            </radialGradient>
            <radialGradient id={`pg-cheek-${size}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%"   stopColor="#FF9580" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FF9580" stopOpacity="0"   />
            </radialGradient>
            <filter id={`pf-shadow-${size}`} x="-20%" y="-20%" width="140%" height="160%">
              <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#D4881A" floodOpacity="0.35" />
            </filter>
          </defs>

          {/* ── Ear nubs (side bumps) ── */}
          <ellipse cx="16" cy="58" rx="9"  ry="11" fill="#D4881A" />
          <ellipse cx="104" cy="58" rx="9" ry="11" fill="#D4881A" />
          <ellipse cx="16" cy="57" rx="5"  ry="7"  fill="#F5A623" />
          <ellipse cx="104" cy="57" rx="5" ry="7"  fill="#F5A623" />

          {/* ── Main head ── */}
          <ellipse
            cx="60" cy="57" rx="42" ry="44"
            fill={`url(#pg-body-${size})`}
            filter={`url(#pf-shadow-${size})`}
          />

          {/* Head bottom highlight (gives roundness) */}
          <ellipse cx="60" cy="92" rx="26" ry="7" fill="#D4881A" opacity="0.35" />

          {/* ── Inner face oval ── */}
          <ellipse cx="60" cy="62" rx="30" ry="32" fill={`url(#pg-face-${size})`} />

          {/* ── Cheeks ── */}
          <circle cx="36" cy="68" r="9"  fill={`url(#pg-cheek-${size})`} />
          <circle cx="84" cy="68" r="9"  fill={`url(#pg-cheek-${size})`} />

          {/* ── Expressions (swap by emotion) ── */}
          <AnimatePresence mode="wait">

            {/* ─────────── HAPPY / ENCOURAGING ─────────────────────────────── */}
            {(emotion === 'happy' || emotion === 'encouraging') && (
              <motion.g
                key="happy"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {/* Eyes */}
                {blink ? (
                  <>
                    <line x1="46" y1="55" x2="56" y2="55" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="64" y1="55" x2="74" y2="55" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    {/* Happy upturned arc eyes */}
                    <path d="M 44 57 Q 51 49 58 57" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                    <path d="M 62 57 Q 69 49 76 57" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                  </>
                )}
                {/* Big smile */}
                <path d="M 45 68 Q 60 82 75 68" stroke="#1A0E00" strokeWidth="3" strokeLinecap="round" fill="none" />
                {/* Smile fill */}
                <path d="M 45 68 Q 60 82 75 68 Q 60 74 45 68 Z" fill="#FF6B4A" opacity="0.9" />
                {/* Teeth glint */}
                <rect x="54" y="69" width="12" height="5" rx="2.5" fill="white" opacity="0.85" />
              </motion.g>
            )}

            {/* ─────────── CELEBRATING ──────────────────────────────────────── */}
            {emotion === 'celebrating' && (
              <motion.g
                key="celebrating"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {/* Star eyes */}
                {blink ? (
                  <>
                    <line x1="45" y1="55" x2="57" y2="55" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="63" y1="55" x2="75" y2="55" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    {/* Left star eye */}
                    <circle cx="51" cy="54" r="6.5" fill="#1A0E00" />
                    <circle cx="49" cy="52" r="2.2" fill="white" />
                    <circle cx="54" cy="57" r="1.2" fill="white" opacity="0.7" />
                    {/* Right star eye */}
                    <circle cx="69" cy="54" r="6.5" fill="#1A0E00" />
                    <circle cx="67" cy="52" r="2.2" fill="white" />
                    <circle cx="72" cy="57" r="1.2" fill="white" opacity="0.7" />
                  </>
                )}
                {/* Big open grin */}
                <path d="M 43 67 Q 60 84 77 67 Q 60 73 43 67 Z" fill="#FF6B4A" />
                <rect x="52" y="69" width="16" height="5.5" rx="2.5" fill="white" opacity="0.88" />
                {/* Party star accents (static SVG ★) */}
                <text x="5"  y="28" fontSize="10" fill="#FFD700" opacity="0.9">★</text>
                <text x="100" y="22" fontSize="8"  fill="#FF6B4A" opacity="0.8">★</text>
                <text x="8"  y="95" fontSize="7"  fill="#FFB347" opacity="0.7">✦</text>
              </motion.g>
            )}

            {/* ─────────── FOCUSED ──────────────────────────────────────────── */}
            {emotion === 'focused' && (
              <motion.g
                key="focused"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {/* Determined brows */}
                <path d="M 43 46 Q 51 42 57 46" stroke="#1A0E00" strokeWidth="3" strokeLinecap="round" fill="none" />
                <path d="M 63 46 Q 69 42 77 46" stroke="#1A0E00" strokeWidth="3" strokeLinecap="round" fill="none" />
                {/* Alert open eyes */}
                {blink ? (
                  <>
                    <line x1="44" y1="55" x2="58" y2="55" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="62" y1="55" x2="76" y2="55" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <circle cx="51" cy="55" r="6" fill="#1A0E00" />
                    <circle cx="49.5" cy="53.5" r="2" fill="white" />
                    <circle cx="69" cy="55" r="6" fill="#1A0E00" />
                    <circle cx="67.5" cy="53.5" r="2" fill="white" />
                  </>
                )}
                {/* Confident closed-lip smile */}
                <path d="M 50 70 Q 60 76 70 70" stroke="#1A0E00" strokeWidth="3" strokeLinecap="round" fill="none" />
                {/* Tiny sweat bead (focus intensity) */}
                <ellipse cx="82" cy="44" rx="2.5" ry="3.5" fill="#FFCF6E" opacity="0.8" />
                <ellipse cx="82" cy="42" rx="1.5" ry="1.5" fill="white" opacity="0.5" />
              </motion.g>
            )}

            {/* ─────────── TIRED / RELAXED ──────────────────────────────────── */}
            {(emotion === 'tired' || emotion === 'relaxed') && (
              <motion.g
                key="tired"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {/* Heavy eyelid effect — flat line eyes */}
                <line x1="44" y1="56" x2="58" y2="56" stroke="#1A0E00" strokeWidth="4"   strokeLinecap="round" />
                <line x1="62" y1="56" x2="76" y2="56" stroke="#1A0E00" strokeWidth="4"   strokeLinecap="round" />
                {/* Lower eyelid arcs for droopy look */}
                <path d="M 44 56 Q 51 61 58 56" stroke="#1A0E00" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
                <path d="M 62 56 Q 69 61 76 56" stroke="#1A0E00" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
                {/* Tiny "o" exhale mouth */}
                <ellipse cx="60" cy="72" rx="4" ry="5" fill="#1A0E00" />
                <ellipse cx="60" cy="72" rx="2.2" ry="3"   fill="#FF6B4A" />
                {/* ZZZ — pure SVG text (no motion.text to avoid errors) */}
                <text x="78" y="42" fontSize="9"  fontWeight="900" fill="#38BDF8" opacity="0.9"
                  fontFamily="Nunito, sans-serif">Z</text>
                <text x="87" y="33" fontSize="7"  fontWeight="900" fill="#38BDF8" opacity="0.7"
                  fontFamily="Nunito, sans-serif">Z</text>
                <text x="93" y="26" fontSize="5.5" fontWeight="900" fill="#38BDF8" opacity="0.5"
                  fontFamily="Nunito, sans-serif">Z</text>
              </motion.g>
            )}

            {/* ─────────── CONCERNED / OVERWHELMED ─────────────────────────── */}
            {emotion === 'concerned' && (
              <motion.g
                key="concerned"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {/* Worried angled brows */}
                <path d="M 43 47 Q 51 44 57 48" stroke="#1A0E00" strokeWidth="3"   strokeLinecap="round" fill="none" />
                <path d="M 63 48 Q 69 44 77 47" stroke="#1A0E00" strokeWidth="3"   strokeLinecap="round" fill="none" />
                {/* Sad droopy eyes */}
                <path d="M 44 57 Q 51 64 58 57" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                <path d="M 62 57 Q 69 64 76 57" stroke="#1A0E00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                {/* Small frown */}
                <path d="M 50 74 Q 60 68 70 74" stroke="#1A0E00" strokeWidth="3"   strokeLinecap="round" fill="none" />
                {/* Sweat drop */}
                <ellipse cx="82" cy="48" rx="2.8" ry="4"   fill="#93C5FD" opacity="0.85" />
                <ellipse cx="82" cy="46" rx="1.5" ry="1.5" fill="white"   opacity="0.6"  />
              </motion.g>
            )}

          </AnimatePresence>

          {/* ── Top highlight gloss ── */}
          <ellipse cx="47" cy="28" rx="12" ry="7" fill="white" opacity="0.22" transform="rotate(-18 47 28)" />

        </svg>
      </motion.div>
    </div>
  );
};
