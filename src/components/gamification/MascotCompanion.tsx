'use client';

import React from 'react';
import { cn } from '@/lib/cn';

export type MascotMood = 'happy' | 'cheer' | 'celebrate' | 'think';

interface MascotCompanionProps {
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const MOOD_DEFAULT_MSG: Record<MascotMood, string> = {
  happy: 'Chào con! Hôm nay mình cùng học vui nhé!',
  cheer: 'Cố lên con ơi! Con làm giỏi lắm!',
  celebrate: 'Tuyệt đỉnh luôn! Thưởng sao vàng cho con nè!',
  think: 'Bình tĩnh nghe kỹ và suy nghĩ một chút nhé!',
};

export function MascotCompanion({
  mood = 'happy',
  message,
  size = 'md',
  className,
}: MascotCompanionProps) {
  const dim = size === 'sm' ? 'w-14 h-14' : size === 'lg' ? 'w-24 h-24' : 'w-20 h-20';
  const bubbleText = message ?? MOOD_DEFAULT_MSG[mood];

  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      {/* Animated Friendly Owl Mascot "Funi" (SVG, zero external deps, reduced-motion safe) */}
      <div
        className={cn(
          'relative shrink-0 rounded-3xl bg-gradient-to-b from-[#EFF6FF] to-[#DBEAFE] border-2 border-[#BAE6FD] p-1.5 flex items-center justify-center shadow-xs',
          dim,
          mood === 'celebrate' && 'motion-safe:animate-bounce'
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* Graduation Cap / Fun Tuft */}
          <polygon points="50,6 22,18 50,28 78,18" fill="#1E293B" />
          <rect x="35" y="21" width="30" height="8" rx="3" fill="#334155" />
          <line x1="74" y1="19" x2="78" y2="32" stroke="#FFC800" strokeWidth="3" strokeLinecap="round" />
          <circle cx="78" cy="34" r="3.5" fill="#FFC800" />

          {/* Owl Body */}
          <ellipse cx="50" cy="62" rx="32" ry="30" fill="#1CB0F6" />
          {/* Belly */}
          <ellipse cx="50" cy="69" rx="20" ry="18" fill="#E0F2FE" />
          {/* Cute Belly Feathers */}
          <path d="M40 65 Q43 68 46 65 M54 65 Q57 68 60 65 M46 73 Q50 76 54 73" stroke="#7DD3FC" strokeWidth="2.5" fill="none" strokeLinecap="round" />

          {/* Wings — raised when cheering or celebrating */}
          {mood === 'celebrate' || mood === 'cheer' ? (
            <>
              <ellipse cx="18" cy="52" rx="10" ry="16" transform="rotate(-35 18 52)" fill="#0284C7" />
              <ellipse cx="82" cy="52" rx="10" ry="16" transform="rotate(35 82 52)" fill="#0284C7" />
            </>
          ) : (
            <>
              <ellipse cx="20" cy="64" rx="9" ry="15" transform="rotate(14 20 64)" fill="#0284C7" />
              <ellipse cx="80" cy="64" rx="9" ry="15" transform="rotate(-14 80 64)" fill="#0284C7" />
            </>
          )}

          {/* Eye Circles */}
          <circle cx="37" cy="48" r="13" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
          <circle cx="63" cy="48" r="13" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />

          {/* Eyes by Mood */}
          {mood === 'celebrate' ? (
            <>
              <path d="M31 48 Q37 40 43 48" stroke="#1E293B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <path d="M57 48 Q63 40 69 48" stroke="#1E293B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </>
          ) : mood === 'cheer' ? (
            <>
              <circle cx="37" cy="48" r="5.5" fill="#1E293B" />
              <circle cx="39" cy="46" r="2" fill="#FFFFFF" />
              <path d="M57 48 Q63 42 69 48" stroke="#1E293B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </>
          ) : mood === 'think' ? (
            <>
              <circle cx="39" cy="46" r="5.5" fill="#1E293B" />
              <circle cx="65" cy="46" r="5.5" fill="#1E293B" />
              <circle cx="41" cy="44" r="2" fill="#FFFFFF" />
              <circle cx="67" cy="44" r="2" fill="#FFFFFF" />
            </>
          ) : (
            <>
              <circle cx="37" cy="48" r="6" fill="#1E293B" />
              <circle cx="63" cy="48" r="6" fill="#1E293B" />
              <circle cx="39" cy="45.5" r="2.2" fill="#FFFFFF" />
              <circle cx="65" cy="45.5" r="2.2" fill="#FFFFFF" />
            </>
          )}

          {/* Rosy Cheeks */}
          <ellipse cx="26" cy="56" rx="4.5" ry="2.5" fill="#FDA4AF" opacity="0.75" />
          <ellipse cx="74" cy="56" rx="4.5" ry="2.5" fill="#FDA4AF" opacity="0.75" />

          {/* Beak */}
          <polygon points="50,51 44,58 56,58" fill="#FF8A3D" />

          {/* Little Feet */}
          <ellipse cx="40" cy="91" rx="6" ry="3.5" fill="#FF8A3D" />
          <ellipse cx="60" cy="91" rx="6" ry="3.5" fill="#FF8A3D" />
        </svg>

        {mood === 'celebrate' && (
          <span className="absolute -top-2 -right-2 text-lg leading-none">✨</span>
        )}
        {mood === 'think' && (
          <span className="absolute -top-2 -right-2 text-lg leading-none">💡</span>
        )}
      </div>

      {bubbleText && (
        <div className="relative rounded-2xl bg-white border-2 border-[#E6ECF5] px-3.5 py-2.5 shadow-2xs max-w-sm">
          <p className="font-display font-bold text-sm sm:text-base text-[#1E293B] leading-snug">
            {bubbleText}
          </p>
        </div>
      )}
    </div>
  );
}
