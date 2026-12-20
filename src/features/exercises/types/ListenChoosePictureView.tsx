'use client';

import React, { useState } from 'react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { KidButton } from '@/components/ui/KidButton';
import { StickySubmitBar } from '@/features/exercises/StickySubmitBar';
import { cn } from '@/lib/cn';

type ListenChoosePicItem = Extract<ExerciseItem, { kind: 'listen_choose_picture' }>;

interface Props {
  item: ListenChoosePicItem;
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

export function ListenChoosePictureView({ item, disabled, onSubmit }: Props) {
  const [shuffledOptions] = useState(() => shuffleOptions(item.options));
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleCheck = () => {
    if (!selectedId) return;
    const correctOpt = item.options.find((o) => o.id === item.answerId);
    onSubmit(selectedId === item.answerId, correctOpt?.label ?? item.answerId);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col items-center gap-2 py-1">
        <AudioPlayButton
          audioUrl={item.audioUrl}
          fallbackText={item.transcript}
          label="Nghe câu hỏi"
        />
        <p className="text-xs sm:text-sm font-bold text-[#64748B]">
          Bấm loa để nghe lại bao nhiêu lần tùy thích nhé!
        </p>
      </div>

      {/* Compact 2-Column Mobile Grid -> All 3 Pictures Fit Above Thumb CTA */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
        {shuffledOptions.map((opt, idx) => {
          const isSelected = selectedId === opt.id;
          const letter = String.fromCharCode(65 + idx);
          const isThirdOdd = shuffledOptions.length === 3 && idx === 2;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                audioManager.playSfx('pop');
                setSelectedId(opt.id);
              }}
              className={cn(
                'p-2 sm:p-3 rounded-2xl sm:rounded-3xl border-2 border-b-4 bg-white text-left transition-all cursor-pointer flex flex-col gap-2',
                isThirdOdd && 'col-span-2 w-[62%] mx-auto sm:col-span-1 sm:w-full',
                isSelected
                  ? 'border-[#1CB0F6] bg-[#EFF6FF] ring-4 ring-[#1CB0F6]/25 -translate-y-0.5'
                  : 'border-[#E6ECF5] hover:border-[#94A3B8]'
              )}
            >
              <div className="aspect-[3/2] w-full rounded-xl sm:rounded-2xl overflow-hidden bg-[#F8FAFC] border border-[#E6ECF5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMediaUrl(opt.imageUrl)}
                  alt={`Tranh ${letter}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center gap-2 px-1">
                <span
                  className={cn(
                    'w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl font-display font-extrabold text-sm sm:text-base flex items-center justify-center',
                    isSelected ? 'bg-[#1CB0F6] text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                  )}
                >
                  {letter}
                </span>
                <span className="font-display font-bold text-sm sm:text-base text-[#64748B]">
                  Tranh {letter}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {!disabled && (
        <StickySubmitBar>
          <KidButton
            variant="success"
            size="lg"
            disabled={!selectedId}
            onClick={handleCheck}
            className="w-full sm:w-64"
          >
            Kiểm tra đáp án
          </KidButton>
        </StickySubmitBar>
      )}
    </div>
  );
}
