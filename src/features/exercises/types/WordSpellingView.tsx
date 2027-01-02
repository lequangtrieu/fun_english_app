'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { ExerciseItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { isAcceptedAnswer } from '@/lib/scoring/normalize';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { KidButton } from '@/components/ui/KidButton';
import { StickySubmitBar } from '@/features/exercises/StickySubmitBar';

type WordSpellingItem = Extract<ExerciseItem, { kind: 'word_spelling' }>;

interface Props {
  item: WordSpellingItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean, correctAnswerText: string) => void;
}

function buildLetterTiles(answer: string, id: string): Array<{ key: string; char: string }> {
  const chars = answer.replace(/\s+/g, '').split('');
  const tiles = chars.map((char, idx) => ({ key: `${id}-${idx}-${char}`, char }));
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0;
  for (let i = tiles.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

export function WordSpellingView({ item, disabled, onSubmit }: Props) {
  const initialTiles = useMemo(
    () =>
      item.scrambledLetters
        ? item.scrambledLetters.map((char, idx) => ({ key: `${item.id}-${idx}-${char}`, char }))
        : buildLetterTiles(item.answer, item.id),
    [item.answer, item.id, item.scrambledLetters]
  );

  const [pickedKeys, setPickedKeys] = useState<string[]>([]);

  const pickedTiles = pickedKeys
    .map((k) => initialTiles.find((t) => t.key === k))
    .filter((t): t is { key: string; char: string } => Boolean(t));

  const remainingTiles = initialTiles.filter((t) => !pickedKeys.includes(t.key));
  const builtWord = pickedTiles.map((t) => t.char).join('');

  const handleCheck = () => {
    const cleanTarget = item.answer.replace(/\s+/g, '');
    const correct = isAcceptedAnswer(builtWord, [cleanTarget, item.answer]);
    onSubmit(correct, item.answer);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
        {item.imageUrl && (
          <div className="w-56 aspect-[3/2] rounded-3xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(item.imageUrl)}
              alt={item.meaningVi}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="text-center sm:text-left space-y-2.5">
          <span className="inline-block px-3 py-1 rounded-full bg-[#FEFCE8] text-[#B45309] font-bold text-sm">
            Nghĩa tiếng Việt
          </span>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
            {item.meaningVi}
          </p>
          {item.audioUrl && (
            <AudioPlayButton
              audioUrl={item.audioUrl}
              fallbackText={item.answer}
              size="sm"
              label="Nghe gợi ý"
            />
          )}
        </div>
      </div>

      {/* Answer Tray */}
      {item.answer.trim().includes(' ') && (
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-extrabold text-[#0369A1]">
          <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE]">
            Gợi ý tách {item.answer.trim().split(/\s+/).length} từ:
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {item.answer
              .trim()
              .split(/\s+/)
              .map((wordPart, wIdx) => (
                <span key={wIdx} className="inline-flex items-center gap-1">
                  {Array.from(wordPart).map((_, cIdx) => (
                    <span
                      key={cIdx}
                      className="w-3.5 h-3.5 rounded bg-white border-2 border-[#7DD3FC] inline-block"
                    />
                  ))}
                </span>
              ))}
          </div>
        </div>
      )}
      <div className="min-h-[76px] rounded-3xl bg-[#EFF6FF] border-2 border-dashed border-[#93C5FD] p-4 flex flex-wrap items-center justify-center gap-2">
        {pickedTiles.length === 0 ? (
          <span className="text-base font-bold text-[#64748B]">
            👇 Chạm vào các chữ cái bên dưới để ghép từ nhé!
          </span>
        ) : (
          pickedTiles.map((t) => (
            <button
              key={t.key}
              type="button"
              disabled={disabled}
              onClick={() => {
                audioManager.playSfx('pop');
                setPickedKeys((prev) => prev.filter((k) => k !== t.key));
              }}
              className="min-w-[48px] min-h-[52px] px-3 rounded-2xl bg-[#1CB0F6] text-white border-b-4 border-[#1492CE] font-display font-extrabold text-2xl cursor-pointer active:translate-y-[2px]"
            >
              {t.char}
            </button>
          ))
        )}
      </div>

      {/* Letter Bank */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {remainingTiles.map((t) => (
          <button
            key={t.key}
            type="button"
            disabled={disabled}
            onClick={() => {
              audioManager.playSfx('pop');
              setPickedKeys((prev) => [...prev, t.key]);
            }}
            className="min-w-[50px] min-h-[54px] px-3.5 rounded-2xl bg-white text-[#1E293B] border-2 border-b-4 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-extrabold text-2xl cursor-pointer active:translate-y-[2px]"
          >
            {t.char}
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
            disabled={pickedKeys.length === 0}
            onClick={handleCheck}
            className="flex-1 sm:flex-none sm:w-60"
          >
            Kiểm tra đáp án
          </KidButton>
        </StickySubmitBar>
      )}
    </div>
  );
}
