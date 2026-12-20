'use client';

import React, { useState } from 'react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { KidButton } from '@/components/ui/KidButton';
import { StickySubmitBar } from '@/features/exercises/StickySubmitBar';
import { cn } from '@/lib/cn';

type MultipleChoiceItem = Extract<ExerciseItem, { kind: 'multiple_choice' }>;

interface Props {
  item: MultipleChoiceItem;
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

export function MultipleChoiceView({ item, disabled, onSubmit }: Props) {
  const [shuffledOptions] = useState(() => shuffleOptions(item.options));
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleCheck = () => {
    if (!selectedId) return;
    const correctOpt = item.options.find((o) => o.id === item.answerId);
    onSubmit(selectedId === item.answerId, correctOpt?.text ?? item.answerId);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {item.imageUrl && (
        <div className="flex justify-center">
          <div className="w-60 aspect-[3/2] rounded-3xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(item.imageUrl)}
              alt="Minh họa câu hỏi"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {item.audioUrl && (
        <div className="flex justify-center">
          <AudioPlayButton audioUrl={item.audioUrl} label="Nghe câu hỏi" />
        </div>
      )}

      <div className="rounded-3xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-5 text-center">
        <p className="font-display font-bold text-xl sm:text-2xl text-[#1E293B] whitespace-pre-line">
          {item.questionText}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {shuffledOptions.map((opt, idx) => {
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
                'min-h-[60px] px-4 py-3.5 rounded-2xl border-2 border-b-4 text-left flex items-center gap-3 transition-all cursor-pointer',
                isSelected
                  ? 'border-[#1CB0F6] bg-[#EFF6FF] text-[#0369A1] ring-4 ring-[#1CB0F6]/20 -translate-y-0.5'
                  : 'border-[#E6ECF5] bg-white text-[#1E293B] hover:border-[#94A3B8]'
              )}
            >
              <span
                className={cn(
                  'w-9 h-9 rounded-xl font-display font-extrabold text-lg flex items-center justify-center shrink-0',
                  isSelected ? 'bg-[#1CB0F6] text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                )}
              >
                {letter}
              </span>
              <span className="font-display font-bold text-lg sm:text-xl leading-snug">
                {opt.text}
              </span>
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
