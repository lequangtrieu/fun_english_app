'use client';

import React, { useState } from 'react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

type ListenChoosePicItem = Extract<ExerciseItem, { kind: 'listen_choose_picture' }>;

interface Props {
  item: ListenChoosePicItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean, correctAnswerText: string) => void;
}

export function ListenChoosePictureView({ item, disabled, onSubmit }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleCheck = () => {
    if (!selectedId) return;
    const correctOpt = item.options.find((o) => o.id === item.answerId);
    onSubmit(selectedId === item.answerId, correctOpt?.label ?? item.answerId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3 py-2">
        <AudioPlayButton
          audioUrl={item.audioUrl}
          fallbackText={item.transcript}
          label="Nghe câu hỏi"
        />
        <p className="text-sm font-bold text-[#64748B]">
          Bấm nút loa để nghe lại bao nhiêu lần tùy thích nhé!
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {item.options.map((opt, idx) => {
          const isSelected = selectedId === opt.id;
          const letter = String.fromCharCode(65 + idx);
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
                'p-3 rounded-3xl border-2 border-b-4 bg-white text-left transition-all cursor-pointer flex flex-col gap-2.5',
                isSelected
                  ? 'border-[#1CB0F6] bg-[#EFF6FF] ring-4 ring-[#1CB0F6]/25 -translate-y-1'
                  : 'border-[#E6ECF5] hover:border-[#94A3B8]'
              )}
            >
              <div className="aspect-[3/2] w-full rounded-2xl overflow-hidden bg-[#F8FAFC] border border-[#E6ECF5]">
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
                    'w-8 h-8 rounded-xl font-display font-extrabold text-base flex items-center justify-center',
                    isSelected ? 'bg-[#1CB0F6] text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                  )}
                >
                  {letter}
                </span>
                <span className="font-display font-bold text-base text-[#64748B]">
                  Tranh {letter}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-center pt-2">
        <KidButton
          variant="success"
          size="lg"
          disabled={disabled || !selectedId}
          onClick={handleCheck}
          className="w-full sm:w-64"
        >
          Kiểm tra đáp án
        </KidButton>
      </div>
    </div>
  );
}
