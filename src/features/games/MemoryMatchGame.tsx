'use client';

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Coins, RotateCcw, Sparkles, Timer } from 'lucide-react';
import type { VocabItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { MascotCompanion } from '@/components/gamification/MascotCompanion';
import { cn } from '@/lib/cn';

interface MemoryCard {
  uid: string;
  pairId: string;
  face: 'image' | 'word';
  vocab: VocabItem;
}

function buildShuffledDeck(items: VocabItem[], pairCount: number): MemoryCard[] {
  const chosen = items.slice(0, Math.min(pairCount, items.length));
  const cards: MemoryCard[] = [];
  for (const v of chosen) {
    cards.push({ uid: `${v.id}-img`, pairId: v.id, face: 'image', vocab: v });
    cards.push({ uid: `${v.id}-wrd`, pairId: v.id, face: 'word', vocab: v });
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function MemoryMatchGame({
  items,
  unitLabel,
  onBack,
}: {
  items: VocabItem[];
  unitLabel: string;
  onBack?: () => void;
}) {
  const { recordMiniGameWin } = useProgressStore();
  const maxPairs = Math.min(8, items.length);
  const [pairCount, setPairCount] = useState<number>(Math.min(6, maxPairs));
  const [cards, setCards] = useState<MemoryCard[]>(() => buildShuffledDeck(items, Math.min(6, maxPairs)));
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  // Preload all audio clips of the chosen cards for instant pronunciation on match
  useEffect(() => {
    for (const v of items.slice(0, pairCount)) {
      audioManager.preload(v.audioUrl);
    }
  }, [items, pairCount]);

  useEffect(() => {
    if (won) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [won]);

  const restart = (nextPairs = pairCount) => {
    setPairCount(nextPairs);
    setCards(buildShuffledDeck(items, nextPairs));
    setFlippedUids([]);
    setMatchedPairIds([]);
    setMoves(0);
    setElapsedSec(0);
    setLocked(false);
    setWon(false);
  };

  const handleFlip = (card: MemoryCard) => {
    if (locked || won) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (flippedUids.includes(card.uid)) return;

    audioManager.playSfx('pop');
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const first = cards.find((c) => c.uid === nextFlipped[0]);
      const second = cards.find((c) => c.uid === nextFlipped[1]);
      if (first && second && first.pairId === second.pairId) {
        // Matched! Play SGK studio pronunciation!
        const nextMatched = [...matchedPairIds, first.pairId];
        setMatchedPairIds(nextMatched);
        setFlippedUids([]);
        audioManager.playSfx('correct');
        void audioManager.playClip(first.vocab.audioUrl, { fallbackText: first.vocab.word });

        if (nextMatched.length === pairCount) {
          setWon(true);
          recordMiniGameWin('memory', 15);
          window.setTimeout(() => {
            audioManager.playSfx('celebrate');
            void confetti({ particleCount: 80, spread: 70, origin: { y: 0.65 } });
          }, 450);
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlippedUids([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <SurfaceCard className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
            🃏 Lật thẻ Trí nhớ • {unitLabel}
          </span>
          <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-xl border border-[#E2E8F0]">
            {[6, maxPairs]
              .filter((v, i, a) => v >= 4 && a.indexOf(v) === i)
              .map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => restart(cnt)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer',
                    pairCount === cnt ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
                  )}
                >
                  {cnt} cặp
                </button>
              ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-extrabold">
          <span className="px-2.5 py-1 rounded-xl bg-[#ECFDDF] text-[#15803D]">
            ✅ {matchedPairIds.length}/{pairCount}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
            Lật: {moves}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-[#FFF7ED] text-[#C2410C] inline-flex items-center gap-1">
            <Timer className="w-3.5 h-3.5" /> {elapsedSec}s
          </span>
          <button
            type="button"
            onClick={() => restart(pairCount)}
            className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-[#E6ECF5] flex items-center justify-center text-[#475569] cursor-pointer hover:border-[#1CB0F6]"
            title="Chơi lại"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </SurfaceCard>

      {/* Win Screen */}
      {won ? (
        <SurfaceCard className="text-center p-6 sm:p-8 space-y-5 bg-gradient-to-b from-[#FEFCE8] via-white to-[#ECFDDF] border-[#86EFAC]">
          <div className="flex justify-center">
            <MascotCompanion
              mood="celebrate"
              size="lg"
              message={`Trí nhớ siêu phàm! Con ghép đúng ${pairCount} cặp trong ${moves} lượt (${elapsedSec} giây)!`}
            />
          </div>
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-extrabold text-lg text-[#B45309]">
            <Coins className="w-5 h-5 text-[#E0A800]" /> +15 Xu Đổi Quà
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <KidButton variant="success" size="md" onClick={() => restart(pairCount)}>
              <RotateCcw className="w-4 h-4" /> Chơi ván mới
            </KidButton>
            {onBack && (
              <KidButton variant="ghost" size="md" onClick={onBack}>
                Chọn game khác
              </KidButton>
            )}
          </div>
        </SurfaceCard>
      ) : (
        /* Responsive 60fps Card Grid: 3 cols on Mobile, 4 cols on Tablet/Desktop */
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
          {cards.map((card) => {
            const isMatched = matchedPairIds.includes(card.pairId);
            const isOpen = isMatched || flippedUids.includes(card.uid);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card)}
                className={cn(
                  'aspect-[4/4.3] rounded-2xl border-2 border-b-4 p-2 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer select-none active:scale-95',
                  isMatched
                    ? 'bg-[#ECFDDF] border-[#58CC02] scale-[0.98]'
                    : isOpen
                      ? 'bg-white border-[#1CB0F6] ring-2 ring-[#1CB0F6]/25'
                      : 'bg-gradient-to-br from-[#1CB0F6] to-[#0284C7] border-[#0369A1] text-white hover:brightness-105'
                )}
              >
                {!isOpen ? (
                  <div className="flex flex-col items-center gap-1">
                    <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-[#FEF08A]" />
                    <span className="font-display font-extrabold text-xs sm:text-sm opacity-90">
                      FunEnglish
                    </span>
                  </div>
                ) : card.face === 'image' ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                    <img
                      src={getMediaUrl(card.vocab.imageUrl)}
                      alt={card.vocab.word}
                      className="w-full h-[80%] object-contain rounded-lg"
                    />
                    {isMatched && (
                      <span className="text-[11px] font-extrabold text-[#15803D] truncate max-w-full">
                        {card.vocab.word}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="px-1 space-y-1">
                    <p className="font-display font-extrabold text-sm sm:text-lg text-[#1E293B] leading-tight break-words">
                      {card.vocab.word}
                    </p>
                    {isMatched && (
                      <p className="text-[11px] sm:text-xs font-bold text-[#15803D]">
                        {card.vocab.meaningVi}
                      </p>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
