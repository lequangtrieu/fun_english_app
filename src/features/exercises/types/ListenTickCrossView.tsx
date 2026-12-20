'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { KidButton } from '@/components/ui/KidButton';
import { StickySubmitBar } from '@/features/exercises/StickySubmitBar';
import { cn } from '@/lib/cn';

type ListenTickCrossItem = Extract<ExerciseItem, { kind: 'listen_tick_cross' }>;

interface Props {
  item: ListenTickCrossItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean, correctAnswerText: string) => void;
}

export function ListenTickCrossView({ item, disabled, onSubmit }: Props) {
  const [selected, setSelected] = useState<boolean | null>(null);

  const handleCheck = () => {
    if (selected === null) return;
    const isCorrect = selected === item.expectedTick;
    onSubmit(
      isCorrect,
      item.expectedTick ? '✓ Đúng (khớp tranh)' : '✗ Sai (không khớp tranh)'
    );
  };

  return (
    <div className="space-y-5 max-w-xl mx-auto">
      <div className="flex flex-col items-center gap-2">
        <AudioPlayButton
          audioUrl={item.audioUrl}
          fallbackText={item.transcript}
          label="Nghe câu mẫu SGK"
        />
        <p className="text-xs sm:text-sm font-bold text-[#64748B]">
          Nghe kỹ câu nói và xem có khớp với bức tranh dưới đây không nhé!
        </p>
      </div>

      <div className="flex justify-center">
        <div className="w-full max-w-[320px] aspect-[3/2] rounded-3xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5] shadow-xs p-2 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getMediaUrl(item.imageUrl)}
            alt={item.pictureLabel}
            className="max-h-full max-w-full object-contain rounded-2xl"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            audioManager.playSfx('pop');
            setSelected(true);
          }}
          className={cn(
            'min-h-[68px] rounded-2xl border-2 border-b-4 font-display font-extrabold text-lg sm:text-xl flex items-center justify-center gap-2 transition-all cursor-pointer active:translate-y-[2px]',
            selected === true
              ? 'bg-[#58CC02] text-white border-[#46A302] ring-4 ring-[#58CC02]/25'
              : 'bg-white text-[#166534] border-[#BBF7D0] hover:border-[#58CC02]'
          )}
        >
          <Check className="w-6 h-6" /> Đúng (✓)
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            audioManager.playSfx('pop');
            setSelected(false);
          }}
          className={cn(
            'min-h-[68px] rounded-2xl border-2 border-b-4 font-display font-extrabold text-lg sm:text-xl flex items-center justify-center gap-2 transition-all cursor-pointer active:translate-y-[2px]',
            selected === false
              ? 'bg-[#FF5C6C] text-white border-[#D94152] ring-4 ring-[#FF5C6C]/25'
              : 'bg-white text-[#BE123C] border-[#FECDD3] hover:border-[#FF5C6C]'
          )}
        >
          <X className="w-6 h-6" /> Sai (✗)
        </button>
      </div>

      {!disabled && (
        <StickySubmitBar>
          <KidButton
            variant="success"
            size="lg"
            disabled={selected === null}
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
