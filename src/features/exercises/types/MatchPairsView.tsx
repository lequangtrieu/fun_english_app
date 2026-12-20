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
  const [matchedLeftIds, setMatchedLeftIds] = useState<string[]>([]);
  const [matchedRightIds, setMatchedRightIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<{ left: string; right: string } | null>(null);
  const [hadMistake, setHadMistake] = useState(false);

  const handleRightTap = (rightPairId: string) => {
    if (disabled || !selectedLeft || matchedRightIds.includes(rightPairId)) return;

    const leftPair = item.pairs.find((p) => p.id === selectedLeft);
    const rightPair = item.pairs.find((p) => p.id === rightPairId);
    const isExactMatch =
      selectedLeft === rightPairId ||
      (leftPair && rightPair && leftPair.right.trim().toLowerCase() === rightPair.right.trim().toLowerCase());

    if (isExactMatch) {
      audioManager.playSfx('correct');
      const nextLeft = [...matchedLeftIds, selectedLeft];
      const nextRight = [...matchedRightIds, rightPairId];
      setMatchedLeftIds(nextLeft);
      setMatchedRightIds(nextRight);
      setSelectedLeft(null);
      setWrongFlash(null);

      if (nextLeft.length === item.pairs.length) {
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
    <div className="space-y-3 sm:space-y-4">
      <p className="text-center text-sm sm:text-base font-bold text-[#64748B]">
        Chạm 1 ô bên trái → chạm ô khớp bên phải ({matchedLeftIds.length}/{item.pairs.length})
      </p>

      {/* Always 2 Parallel Columns Even on Mobile — Zero Up/Down Scrolling! */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        {/* Left Column */}
        <div className="space-y-2.5 sm:space-y-3">
          {item.pairs.map((p) => {
            const isMatched = matchedLeftIds.includes(p.id);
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
                  'w-full min-h-[62px] sm:min-h-[64px] px-2.5 sm:px-4 py-2.5 rounded-2xl border-2 border-b-4 text-left font-display font-bold text-[14px] sm:text-lg leading-snug flex items-center justify-between gap-1.5 transition-all cursor-pointer',
                  isMatched && 'bg-[#ECFDDF] border-[#58CC02] text-[#166534] opacity-85 cursor-default',
                  !isMatched && isWrong && 'bg-[#FFF0F2] border-[#FF5C6C] text-[#9F1239]',
                  !isMatched && !isWrong && isSelected && 'bg-[#EFF6FF] border-[#1CB0F6] text-[#0369A1] ring-2 sm:ring-4 ring-[#1CB0F6]/25',
                  !isMatched && !isWrong && !isSelected && 'bg-white border-[#E6ECF5] text-[#1E293B] hover:border-[#94A3B8]'
                )}
              >
                <span className="break-words">{p.left}</span>
                {isMatched && <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#58CC02] shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="space-y-2.5 sm:space-y-3">
          {rightOrder.map((p) => {
            const isMatched = matchedRightIds.includes(p.id);
            const isWrong = wrongFlash?.right === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabled || isMatched || !selectedLeft}
                onClick={() => handleRightTap(p.id)}
                className={cn(
                  'w-full min-h-[62px] sm:min-h-[64px] px-2.5 sm:px-4 py-2.5 rounded-2xl border-2 border-b-4 text-left font-bold text-[14px] sm:text-lg leading-snug flex items-center justify-between gap-1.5 transition-all cursor-pointer',
                  isMatched && 'bg-[#ECFDDF] border-[#58CC02] text-[#166534] opacity-85 cursor-default',
                  !isMatched && isWrong && 'bg-[#FFF0F2] border-[#FF5C6C] text-[#9F1239]',
                  !isMatched && !isWrong && selectedLeft && 'bg-[#FFFDF7] border-[#FF8A3D]/60 text-[#1E293B] hover:bg-[#FFF7ED]',
                  !isMatched && !isWrong && !selectedLeft && 'bg-white border-[#E6ECF5] text-[#475569]'
                )}
              >
                <span className="break-words">{p.right}</span>
                {isMatched && <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#58CC02] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
