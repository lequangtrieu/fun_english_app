'use client';

import React, { useState } from 'react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { isAcceptedAnswer } from '@/lib/scoring/normalize';
import { KidButton } from '@/components/ui/KidButton';
import { StickySubmitBar } from '@/features/exercises/StickySubmitBar';
import { cn } from '@/lib/cn';

type FillInBlankItem = Extract<ExerciseItem, { kind: 'fill_in_blank' }>;

interface Props {
  item: FillInBlankItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean, correctAnswerText: string) => void;
}

function shuffleWords(words: string[]): string[] {
  const copy = [...words];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function FillInBlankView({ item, disabled, onSubmit }: Props) {
  const [shuffledWordBank] = useState(() =>
    item.wordBank && item.wordBank.length > 0 ? shuffleWords(item.wordBank) : []
  );
  const [value, setValue] = useState('');
  const parts = item.sentenceWithBlank.split('_____');

  const handleCheck = () => {
    if (!value.trim()) return;
    const correct = isAcceptedAnswer(value, item.acceptedAnswers);
    onSubmit(correct, item.acceptedAnswers[0]);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {item.imageUrl && (
        <div className="flex justify-center">
          <div className="w-64 aspect-[3/2] rounded-3xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(item.imageUrl)}
              alt="Minh họa câu hỏi"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Sentence Display */}
      <div className="rounded-3xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-5 sm:p-6 text-center">
        <p className="font-display font-bold text-2xl sm:text-3xl text-[#1E293B] leading-relaxed">
          {parts[0]}
          <span
            className={cn(
              'inline-block min-w-[120px] mx-2 px-3 py-0.5 rounded-2xl border-2 border-dashed align-baseline',
              value
                ? 'bg-[#EFF6FF] border-[#1CB0F6] text-[#0369A1]'
                : 'bg-white border-[#94A3B8] text-[#94A3B8]'
            )}
          >
            {value || '_____'}
          </span>
          {parts.slice(1).join('_____')}
        </p>
      </div>

      {/* Word Bank OR Text Input */}
      {shuffledWordBank.length > 0 ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {shuffledWordBank.map((word) => {
            const isSelected = value === word;
            return (
              <button
                key={word}
                type="button"
                disabled={disabled}
                onClick={() => {
                  audioManager.playSfx('pop');
                  setValue(word);
                }}
                className={cn(
                  'min-h-[54px] px-5 py-2.5 rounded-2xl border-2 border-b-4 font-display font-bold text-xl transition-all cursor-pointer',
                  isSelected
                    ? 'bg-[#1CB0F6] text-white border-[#1492CE] -translate-y-0.5'
                    : 'bg-white text-[#1E293B] border-[#CBD5E1] hover:border-[#1CB0F6]'
                )}
              >
                {word}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="max-w-md mx-auto">
          <input
            type="text"
            disabled={disabled}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && value.trim()) handleCheck();
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="text"
            lang="en"
            placeholder="Gõ từ tiếng Anh vào đây..."
            className="w-full min-h-[56px] px-5 py-3 rounded-2xl border-2 border-[#CBD5E1] bg-white font-display font-bold text-xl text-center focus:outline-none focus:border-[#1CB0F6] focus:ring-4 focus:ring-[#1CB0F6]/20"
          />
        </div>
      )}

      {!disabled && (
        <StickySubmitBar>
          <KidButton
            variant="success"
            size="lg"
            disabled={!value.trim()}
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
