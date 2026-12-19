'use client';

import React, { useState } from 'react';
import { Volume2, Lock } from 'lucide-react';
import { audioManager } from '@/lib/audio/AudioManager';
import { cn } from '@/lib/cn';

interface ExamAudioPlayerProps {
  audioUrl: string;
  maxReplays: number;
  usedPlays: number;
  onConsumePlay: () => void;
  fallbackText?: string;
  label?: string;
}

export function ExamAudioPlayer({
  audioUrl,
  maxReplays,
  usedPlays,
  onConsumePlay,
  fallbackText,
  label = 'Bấm nghe băng thi',
}: ExamAudioPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const remaining = Math.max(0, maxReplays - usedPlays);
  const exhausted = remaining === 0 && !playing;

  const handlePlay = () => {
    if (playing || remaining <= 0) return;
    onConsumePlay();
    void audioManager.playClip(audioUrl, {
      rate: 1.0,
      fallbackText,
      onStart: () => setPlaying(true),
      onEnd: () => setPlaying(false),
      onError: () => setPlaying(false),
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-3 sm:p-4">
      <button
        type="button"
        disabled={exhausted || playing}
        onClick={handlePlay}
        className={cn(
          'min-h-[50px] px-5 py-2.5 rounded-2xl font-display font-extrabold text-base sm:text-lg inline-flex items-center gap-2 border-b-4 transition-all select-none',
          exhausted
            ? 'bg-[#CBD5E1] text-[#64748B] border-[#94A3B8] cursor-not-allowed'
            : playing
              ? 'bg-[#0284C7] text-white border-[#0369A1] ring-4 ring-[#1CB0F6]/40 animate-pulse cursor-wait'
              : 'bg-[#1CB0F6] text-white border-[#1492CE] hover:bg-[#29B9FF] active:border-b-0 active:translate-y-[3px] cursor-pointer'
        )}
      >
        {exhausted ? (
          <>
            <Lock className="w-5 h-5" /> Đã hết lượt nghe
          </>
        ) : (
          <>
            <Volume2 className="w-5 h-5" /> {playing ? 'Đang phát băng...' : label}
          </>
        )}
      </button>

      <div className="flex items-center gap-1.5 text-sm font-extrabold">
        <span
          className={cn(
            'px-3 py-1 rounded-full border',
            remaining === 2
              ? 'bg-white text-[#0369A1] border-[#BAE6FD]'
              : remaining === 1
                ? 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
                : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
          )}
        >
          🎧 Còn {remaining}/{maxReplays} lượt nghe
        </span>
      </div>
    </div>
  );
}

