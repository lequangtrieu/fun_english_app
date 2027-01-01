'use client';

import React from 'react';
import { MessageCircle, Volume2 } from 'lucide-react';
import type { SentencePattern } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { cn } from '@/lib/cn';

export function LessonDialogue({ pattern }: { pattern: SentencePattern }) {
  if (pattern.dialogues.length === 0) return null;

  return (
    <SurfaceCard className="p-4 sm:p-6 space-y-3.5">
      <div className="flex items-center gap-2">
        <MessageCircle className="w-5 h-5 text-[#1CB0F6]" />
        <h4 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
          Hội thoại SGK (Chạm để nghe)
        </h4>
      </div>

      <div className="space-y-2.5">
        {pattern.dialogues.map((line, i) => {
          const isRight = i % 2 === 1;
          return (
            <div
              key={`${pattern.id}-d-${i}`}
              className={cn('flex', isRight ? 'justify-end' : 'justify-start')}
            >
              <button
                type="button"
                onClick={() =>
                  void audioManager.playClip(line.audioUrl, { fallbackText: line.en })
                }
                className={cn(
                  'max-w-[92%] sm:max-w-[78%] text-left rounded-2xl sm:rounded-3xl p-3.5 border-2 transition-all cursor-pointer active:scale-[0.99]',
                  isRight
                    ? 'bg-[#ECFDDF] border-[#BBF7D0]'
                    : 'bg-[#EFF6FF] border-[#BFDBFE]'
                )}
              >
                <div className="flex items-center justify-between gap-3 mb-0.5">
                  <span className="font-display font-extrabold text-xs sm:text-sm text-[#1D4ED8]">
                    {line.speaker}
                  </span>
                  <Volume2 className="w-4 h-4 text-[#1CB0F6] shrink-0" />
                </div>
                <p className="font-bold text-base sm:text-lg text-[#1E293B] leading-snug">
                  {line.en}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#64748B] mt-0.5">
                  {line.vi}
                </p>
              </button>
            </div>
          );
        })}
      </div>
    </SurfaceCard>
  );
}
