'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { isAcceptedAnswer } from '@/lib/scoring/normalize';
import { KidButton } from '@/components/ui/KidButton';
import { StickySubmitBar } from '@/features/exercises/StickySubmitBar';

type ReorderWordsItem = Extract<ExerciseItem, { kind: 'reorder_words' }>;

interface Props {
  item: ReorderWordsItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean, correctAnswerText: string) => void;
}

export function ReorderWordsView({ item, disabled, onSubmit }: Props) {
  const tokens = useMemo(
    () => item.chunks.map((word, idx) => ({ key: `${item.id}-tok-${idx}`, word })),
    [item.chunks, item.id]
  );

  const [pickedKeys, setPickedKeys] = useState<string[]>([]);

  const pickedTokens = pickedKeys
    .map((k) => tokens.find((t) => t.key === k))
    .filter((t): t is { key: string; word: string } => Boolean(t));

  const remainingTokens = tokens.filter((t) => !pickedKeys.includes(t.key));
  const sentence = pickedTokens.map((t) => t.word).join(' ');

  const handleCheck = () => {
    const correct = isAcceptedAnswer(sentence, item.acceptedSentences);
    onSubmit(correct, item.acceptedSentences[0]);
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {item.imageUrl && (
        <div className="flex justify-center">
          <div className="w-60 aspect-[3/2] rounded-3xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(item.imageUrl)}
              alt="Minh họa câu"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {item.hintVi && (
        <p className="text-center text-base font-bold text-[#FF8A3D] bg-[#FFF7ED] border border-[#FED7AA] rounded-2xl px-4 py-2">
          💡 {item.hintVi}
        </p>
      )}

      {/* Answer Tray (Tap-to-Remove) */}
      <div className="min-h-[88px] rounded-3xl bg-[#EFF6FF] border-2 border-dashed border-[#93C5FD] p-4 flex flex-wrap items-center justify-center gap-2.5">
        {pickedTokens.length === 0 ? (
          <span className="text-base font-bold text-[#64748B]">
            👇 Chạm vào từng thẻ từ bên dưới để xếp thành câu đúng nhé!
          </span>
        ) : (
          pickedTokens.map((tok) => (
            <button
              key={tok.key}
              type="button"
              disabled={disabled}
              onClick={() => {
                audioManager.playSfx('pop');
                setPickedKeys((prev) => prev.filter((k) => k !== tok.key));
              }}
              className="min-h-[50px] px-4 py-2 rounded-2xl bg-[#1CB0F6] text-white border-b-4 border-[#1492CE] font-display font-bold text-xl cursor-pointer active:translate-y-[2px]"
            >
              {tok.word}
            </button>
          ))
        )}
      </div>

      {/* Word Bank (Tap-to-Add) */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 min-h-[60px]">
        {remainingTokens.map((tok) => (
          <button
            key={tok.key}
            type="button"
            disabled={disabled}
            onClick={() => {
              audioManager.playSfx('pop');
              setPickedKeys((prev) => [...prev, tok.key]);
            }}
            className="min-h-[52px] px-4 py-2.5 rounded-2xl bg-white text-[#1E293B] border-2 border-b-4 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-bold text-xl cursor-pointer active:translate-y-[2px]"
          >
            {tok.word}
          </button>
        ))}
      </div>

      {!disabled && (
        <StickySubmitBar>
          <KidButton
            variant="secondary"
            size="md"
            disabled={pickedKeys.length === 0}
            onClick={() => setPickedKeys([])}
          >
            <RotateCcw className="w-4 h-4" /> Xếp lại
          </KidButton>
          <KidButton
            variant="success"
            size="lg"
            disabled={pickedKeys.length !== tokens.length}
            onClick={handleCheck}
            className="flex-1 sm:flex-none sm:w-64"
          >
            Kiểm tra câu
          </KidButton>
        </StickySubmitBar>
      )}
    </div>
  );
}
