'use client';

import React, { useState } from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { audioManager } from '@/lib/audio/AudioManager';
import { cn } from '@/lib/cn';

interface AudioPlayButtonProps {
  audioUrl: string;
  fallbackText?: string;
  showSlow?: boolean;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
  onPlayStart?: () => void;
}

export function AudioPlayButton({
  audioUrl,
  fallbackText,
  showSlow = true,
  label = 'Nghe',
  size = 'md',
  className,
  onPlayStart,
}: AudioPlayButtonProps) {
  const [playingRate, setPlayingRate] = useState<null | 1.0 | 0.8>(null);

  const handlePlay = (rate: 1.0 | 0.8, e: React.MouseEvent) => {
    e.stopPropagation();
    void audioManager.playClip(audioUrl, {
      rate,
      fallbackText,
      onStart: () => {
        setPlayingRate(rate);
        onPlayStart?.();
      },
      onEnd: () => setPlayingRate(null),
      onError: () => setPlayingRate(null),
    });
  };

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <button
        type="button"
        onClick={(e) => handlePlay(1.0, e)}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-display font-bold rounded-2xl border-b-4 transition-all cursor-pointer select-none',
          'bg-[#1CB0F6] text-white border-[#1492CE] hover:bg-[#29B9FF] active:border-b-0 active:translate-y-[3px]',
          size === 'sm' ? 'min-h-[44px] px-3.5 text-base' : 'min-h-[50px] px-5 text-lg',
          playingRate === 1.0 && 'ring-4 ring-[#1CB0F6]/40 animate-pulse'
        )}
        aria-label="Nghe phát âm chuẩn SGK"
      >
        <Volume2 className="w-5 h-5 shrink-0" />
        <span>{label}</span>
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={(e) => handlePlay(0.8, e)}
          title="Nghe chậm 0.8x"
          className={cn(
            'inline-flex items-center justify-center gap-1.5 font-display font-bold rounded-2xl border-2 border-b-4 transition-all cursor-pointer select-none',
            'bg-[#FFF8DC] text-[#B45309] border-[#FDE047] hover:bg-[#FEF08A] active:border-b-2 active:translate-y-[2px]',
            size === 'sm' ? 'min-h-[44px] px-3 text-sm' : 'min-h-[50px] px-3.5 text-base',
            playingRate === 0.8 && 'ring-4 ring-[#FFC800]/50 animate-pulse'
          )}
          aria-label="Nghe chậm 0.8 lần"
        >
          <Turtle className="w-5 h-5 shrink-0" />
          <span className="hidden sm:inline">Chậm</span>
        </button>
      )}
    </div>
  );
}
