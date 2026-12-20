'use client';

import React, { useState } from 'react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { KidButton } from '@/components/ui/KidButton';
import { StickySubmitBar } from '@/features/exercises/StickySubmitBar';
import { cn } from '@/lib/cn';

type PictureToWordItem = Extract<ExerciseItem, { kind: 'picture_to_word' }>;

interface Props {
  item: PictureToWordItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean, correctAnswerText: string) => void;
}

function shuffleOptions<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function PictureToWordView({ item, disabled, onSubmit }: Props) {
  const [shuffledOptions] = useState(() => shuffleOptions(item.options));
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <div className="w-full max-w-[340px] aspect-[3/2] rounded-3xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5] shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getMediaUrl(item.imageUrl)}
            alt="Minh họa từ vựng"
            className="w-full h-full object-cover"
          />
        </div>
        {item.audioUrl && (
          <AudioPlayButton
            audioUrl={item.audioUrl}
            fallbackText={item.answer}
            size="sm"
            label="Gợi ý phát âm"
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl mx-auto">
        {shuffledOptions.map((opt) => {
          const isSelected = selected === opt;
          return (
            <button
              key={opt}
              type="button"
              disabled={disabled}
              onClick={() => {
                audioManager.playSfx('pop');
                setSelected(opt);
              }}
              className={cn(
                'min-h-[60px] px-5 py-3.5 rounded-2xl border-2 border-b-4 font-display font-bold text-xl text-center transition-all cursor-pointer',
                isSelected
                  ? 'border-[#1CB0F6] bg-[#EFF6FF] text-[#0369A1] ring-4 ring-[#1CB0F6]/20 -translate-y-0.5'
                  : 'border-[#E6ECF5] bg-white text-[#1E293B] hover:border-[#94A3B8]'
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {!disabled && (
        <StickySubmitBar>
          <KidButton
            variant="success"
            size="lg"
            disabled={!selected}
            onClick={() => selected && onSubmit(selected === item.answer, item.answer)}
            className="w-full sm:w-64"
          >
            Kiểm tra đáp án
          </KidButton>
        </StickySubmitBar>
      )}
    </div>
  );
}
