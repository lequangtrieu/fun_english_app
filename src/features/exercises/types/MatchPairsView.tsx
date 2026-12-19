'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { ExerciseItem } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { cn } from '@/lib/cn';

type MatchPairsItem = Extract<ExerciseItem, { kind: 'match_pairs' }>;

interface Props {
  item: MatchPairsItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean, correctAnswerText: string) => void;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function MatchPairsView({ item, disabled, onSubmit }: Props) {
  const rightOrder = useMemo(
    () => deterministicShuffle(item.pairs, item.id + '-right'),
    [item.id, item.pairs]
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<{ left: string; right: string } | null>(null);
  const [hadMistake, setHadMistake] = useState(false);

  const handleRightTap = (rightPairId: string) => {
    if (disabled || !selectedLeft || matchedIds.includes(rightPairId)) return;

    if (selectedLeft === rightPairId) {
      audioManager.playSfx('correct');
      const nextMatched = [...matchedIds, rightPairId];
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setWrongFlash(null);

      if (nextMatched.length === item.pairs.length) {
        onSubmit(
          !hadMistake,
          item.pairs.map((p) => `${p.left} = ${p.right}`).join(' • ')
        );
      }
    } else {
      audioManager.playSfx('wrong');
      setHadMistake(true);
      setWrongFlash({ left: selectedLeft, right: rightPairId });
      setTimeout(() => {
        setWrongFlash(null);
        setSelectedLeft(null);
      }, 650);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-center text-base font-bold text-[#64748B]">
        Chạm 1 ô bên trái rồi chạm ô tương ứng bên phải để ghép cặp ({matchedIds.length}/
        {item.pairs.length})
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Left Column */}
        <div className="space-y-3">
          {item.pairs.map((p) => {
            const isMatched = matchedIds.includes(p.id);
            const isSelected = selectedLeft === p.id;
            const isWrong = wrongFlash?.left === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabled || isMatched}
                onClick={() => {
                  audioManager.playSfx('pop');
                  setSelectedLeft(p.id);
                  if (p.leftAudioUrl) {
                    void audioManager.playClip(p.leftAudioUrl, { fallbackText: p.left });
                  }
                }}
                className={cn(
                  'w-full min-h-[60px] px-4 py-3 rounded-2xl border-2 border-b-4 text-left font-display font-bold text-lg flex items-center justify-between gap-2 transition-all cursor-pointer',
                  isMatched && 'bg-[#ECFDDF] border-[#58CC02] text-[#166534] opacity-85 cursor-default',
                  !isMatched && isWrong && 'bg-[#FFF0F2] border-[#FF5C6C] text-[#9F1239]',
                  !isMatched && !isWrong && isSelected && 'bg-[#EFF6FF] border-[#1CB0F6] text-[#0369A1] ring-4 ring-[#1CB0F6]/20',
                  !isMatched && !isWrong && !isSelected && 'bg-white border-[#E6ECF5] text-[#1E293B] hover:border-[#94A3B8]'
                )}
              >
                <span>{p.left}</span>
                {isMatched && <CheckCircle2 className="w-5 h-5 text-[#58CC02] shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="space-y-3">
          {rightOrder.map((p) => {
            const isMatched = matchedIds.includes(p.id);
            const isWrong = wrongFlash?.right === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabled || isMatched || !selectedLeft}
                onClick={() => handleRightTap(p.id)}
                className={cn(
                  'w-full min-h-[60px] px-4 py-3 rounded-2xl border-2 border-b-4 text-left font-bold text-lg flex items-center justify-between gap-2 transition-all cursor-pointer',
                  isMatched && 'bg-[#ECFDDF] border-[#58CC02] text-[#166534] opacity-85 cursor-default',
                  !isMatched && isWrong && 'bg-[#FFF0F2] border-[#FF5C6C] text-[#9F1239]',
                  !isMatched && !isWrong && selectedLeft && 'bg-[#FFFDF7] border-[#FF8A3D]/60 text-[#1E293B] hover:bg-[#FFF7ED]',
                  !isMatched && !isWrong && !selectedLeft && 'bg-white border-[#E6ECF5] text-[#475569]'
                )}
              >
                <span>{p.right}</span>
                {isMatched && <CheckCircle2 className="w-5 h-5 text-[#58CC02] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
