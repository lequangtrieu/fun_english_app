'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  Turtle,
  Lightbulb,
  Delete,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Trophy,
  Keyboard,
} from 'lucide-react';
import type { VocabItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

const EXTRA_LETTERS = 'aeiourstlnmdcpbhg';

interface Tile {
  uid: string;
  char: string;
  used: boolean;
}

function isLetterChar(ch: string): boolean {
  return /[a-zA-Z]/.test(ch);
}

function buildTiles(word: string, seed: number): Tile[] {
  const letters = word
    .split('')
    .filter(isLetterChar)
    .map((c) => c.toLowerCase());

  // Add 2 gentle distractors (3 max if short word)
  const distractors: string[] = [];
  for (let i = 0; i < EXTRA_LETTERS.length && distractors.length < 2; i++) {
    const pick = EXTRA_LETTERS[(seed * 7 + i * 3) % EXTRA_LETTERS.length];
    if (!letters.includes(pick) && !distractors.includes(pick)) {
      distractors.push(pick);
    }
  }

  const all = [...letters, ...distractors].map((char, idx) => ({
    uid: `${seed}-${idx}-${char}`,
    char,
    used: false,
  }));

  // Deterministic Fisher-Yates shuffle based on seed
  for (let i = all.length - 1; i > 0; i--) {
    const j = (seed * 31 + i * 17) % (i + 1);
    const tmp = all[i];
    all[i] = all[j];
    all[j] = tmp;
  }
  return all;
}

export function VocabDictationSprint({
  unitId,
  items,
}: {
  unitId: string;
  items: VocabItem[];
}) {
  const [index, setIndex] = useState(0);
  const [seed, setSeed] = useState(1);
  const [typedSlots, setTypedSlots] = useState<Array<{ char: string; tileUid: string | null }>>([]);
  const [tiles, setTiles] = useState<Tile[]>(() => buildTiles(items[0]?.word ?? '', 1));
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const { markVocabStatus, recordUnitStation, recordMiniGameWin } = useProgressStore();
  const current = items[index];

  const targetLetters = useMemo(
    () =>
      (current?.word ?? '')
        .split('')
        .filter(isLetterChar)
        .map((c) => c.toLowerCase()),
    [current?.word]
  );

  const resetWord = useCallback(
    (nextIdx: number, nextSeed: number) => {
      const nextWord = items[nextIdx]?.word ?? '';
      setTiles(buildTiles(nextWord, nextSeed));
      setTypedSlots([]);
      setStatus('playing');
      setHintsUsed(0);
      if (items[nextIdx]?.audioUrl) {
        void audioManager.playClip(items[nextIdx].audioUrl, { fallbackText: nextWord });
      }
    },
    [items]
  );

  // Auto-play first word audio gently on mount (preload next)
  useEffect(() => {
    const nextItem = items[index + 1];
    if (nextItem?.audioUrl) audioManager.preload(nextItem.audioUrl);
  }, [index, items]);

  const checkWordCompletion = useCallback(
    (nextTyped: Array<{ char: string; tileUid: string | null }>) => {
      if (!current) return;
      if (nextTyped.length < targetLetters.length) {
        setStatus('playing');
        return;
      }

      const attempt = nextTyped.map((t) => t.char.toLowerCase()).join('');
      const expected = targetLetters.join('');
      if (attempt === expected) {
        setStatus('correct');
        audioManager.playSfx('correct');
        setCorrectCount((c) => c + 1);
        if (hintsUsed === 0) {
          markVocabStatus(current.id, 'mastered');
        }
        void audioManager.playClip(current.audioUrl, { fallbackText: current.word });
      } else {
        setStatus('wrong');
        audioManager.playSfx('wrong');
      }
    },
    [current, hintsUsed, markVocabStatus, targetLetters]
  );

  const handleTapTile = useCallback(
    (tile: Tile) => {
      if (status === 'correct' || tile.used || typedSlots.length >= targetLetters.length) return;
      audioManager.playSfx('pop');
      const nextTiles = tiles.map((t) => (t.uid === tile.uid ? { ...t, used: true } : t));
      const nextTyped = [...typedSlots, { char: tile.char, tileUid: tile.uid }];
      setTiles(nextTiles);
      setTypedSlots(nextTyped);
      checkWordCompletion(nextTyped);
    },
    [checkWordCompletion, status, targetLetters.length, tiles, typedSlots]
  );

  const handleBackspace = useCallback(() => {
    if (status === 'correct' || typedSlots.length === 0) return;
    audioManager.playSfx('pop');
    const last = typedSlots[typedSlots.length - 1];
    const nextTyped = typedSlots.slice(0, -1);
    setTypedSlots(nextTyped);
    setStatus('playing');
    if (last.tileUid) {
      setTiles((prev) => prev.map((t) => (t.uid === last.tileUid ? { ...t, used: false } : t)));
    }
  }, [status, typedSlots]);

  const handleClearWord = useCallback(() => {
    if (status === 'correct') return;
    setTypedSlots([]);
    setTiles((prev) => prev.map((t) => ({ ...t, used: false })));
    setStatus('playing');
  }, [status]);

  const handleHint = useCallback(() => {
    if (status === 'correct' || !current) return;
    // Find first slot that doesn't match targetLetters
    let mismatchIdx = typedSlots.findIndex((s, i) => s.char.toLowerCase() !== targetLetters[i]);
    let baseTyped = typedSlots;
    let baseTiles = tiles;

    if (mismatchIdx !== -1) {
      // Roll back to mismatchIdx
      const removed = typedSlots.slice(mismatchIdx);
      const removedUids = new Set(removed.map((r) => r.tileUid).filter(Boolean));
      baseTyped = typedSlots.slice(0, mismatchIdx);
      baseTiles = tiles.map((t) => (removedUids.has(t.uid) ? { ...t, used: false } : t));
    } else {
      mismatchIdx = typedSlots.length;
    }

    if (mismatchIdx >= targetLetters.length) return;
    const neededChar = targetLetters[mismatchIdx];
    const matchingTile = baseTiles.find((t) => !t.used && t.char.toLowerCase() === neededChar);
    const nextTiles = matchingTile
      ? baseTiles.map((t) => (t.uid === matchingTile.uid ? { ...t, used: true } : t))
      : baseTiles;
    const nextTyped = [...baseTyped, { char: neededChar, tileUid: matchingTile?.uid ?? null }];

    audioManager.playSfx('pop');
    setHintsUsed((h) => h + 1);
    setTiles(nextTiles);
    setTypedSlots(nextTyped);
    checkWordCompletion(nextTyped);
  }, [checkWordCompletion, current, status, targetLetters, tiles, typedSlots]);

  const handleNext = useCallback(() => {
    if (index + 1 >= items.length) {
      setFinished(true);
      recordUnitStation(unitId, 'vocabDone');
      recordMiniGameWin('wordpop', 15);
      audioManager.playSfx('celebrate');
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
      return;
    }
    const nextIdx = index + 1;
    const nextSeed = seed + 1;
    setIndex(nextIdx);
    setSeed(nextSeed);
    resetWord(nextIdx, nextSeed);
  }, [index, items.length, recordMiniGameWin, recordUnitStation, resetWord, seed, unitId]);

  // Desktop keyboard typing support!
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'Enter' && status === 'correct') {
        e.preventDefault();
        handleNext();
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key) && status !== 'correct') {
        const keyLower = e.key.toLowerCase();
        const found = tiles.find((t) => !t.used && t.char === keyLower);
        if (found) {
          e.preventDefault();
          handleTapTile(found);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, handleBackspace, handleNext, handleTapTile, status, tiles]);

  if (!current) return null;

  if (finished) {
    return (
      <SurfaceCard className="text-center py-8 space-y-4 bg-gradient-to-b from-[#FEFCE8] to-white border-[#FDE047]">
        <div className="w-16 h-16 rounded-3xl bg-[#FFC800] text-white flex items-center justify-center mx-auto shadow-sm">
          <Trophy className="w-9 h-9" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
            Tuyệt vời! Bé đã ghép đúng {correctCount}/{items.length} từ! 🎉
          </h3>
          <p className="text-sm sm:text-base font-bold text-[#64748B]">
            +15 Xu Đổi Quà 🪙 đã được cộng vào kho! Ghi nhớ mặt chữ thế này thi Writing chắc chắn điểm cao!
          </p>
        </div>
        <div className="flex justify-center">
          <KidButton
            variant="primary"
            size="md"
            onClick={() => {
              const nextSeed = seed + 3;
              setFinished(false);
              setIndex(0);
              setSeed(nextSeed);
              setCorrectCount(0);
              resetWord(0, nextSeed);
            }}
          >
            <RotateCcw className="w-4 h-4" /> Luyện lại từ đầu
          </KidButton>
        </div>
      </SurfaceCard>
    );
  }

  // Build visual slots preserving spaces/punctuation so kids see exact phrase layout
  let letterSlotIdx = 0;
  const wordTokens = current.word.split(' ');

  return (
    <SurfaceCard className="space-y-4 sm:space-y-5 border-[#1CB0F6]/40 bg-gradient-to-b from-[#F0F9FF]/50 to-white">
      {/* Header Progress */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] font-display font-extrabold text-xs sm:text-sm">
          <Keyboard className="w-4 h-4" /> Nghe – Ghép chính tả • Từ {index + 1}/{items.length}
        </span>
        <span className="text-xs sm:text-sm font-bold text-[#64748B]">
          Lesson {current.lesson}
        </span>
      </div>

      {/* Picture + Audio + Meaning */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white rounded-2xl border-2 border-[#E6ECF5] p-4">
        <div className="w-36 h-28 sm:w-44 sm:h-32 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center p-2 shrink-0">
          <img
            src={getMediaUrl(current.imageUrl)}
            alt={current.meaningVi}
            className="max-h-full max-w-full object-contain"
          />
        </div>

        <div className="flex-1 text-center sm:text-left space-y-2.5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
              Nghĩa tiếng Việt
            </p>
            <p className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
              {current.meaningVi}
            </p>
            {current.ipa && status === 'correct' && (
              <p className="text-sm font-bold text-[#0284C7]">{current.ipa}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <KidButton
              variant="primary"
              size="sm"
              onClick={() => void audioManager.playClip(current.audioUrl, { fallbackText: current.word })}
            >
              <Volume2 className="w-4 h-4" /> Nghe từ SGK
            </KidButton>
            <KidButton
              variant="secondary"
              size="sm"
              onClick={() =>
                void audioManager.playClip(current.audioUrl, { rate: 0.8, fallbackText: current.word })
              }
            >
              <Turtle className="w-4 h-4 text-[#16A34A]" /> Chậm 0.8x
            </KidButton>
          </div>
        </div>
      </div>

      {/* Letter Answer Slots */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 py-2">
        {wordTokens.map((tok, tIdx) => (
          <div key={tIdx} className="inline-flex items-center gap-1 sm:gap-1.5">
            {tok.split('').map((ch, cIdx) => {
              if (!isLetterChar(ch)) {
                return (
                  <span
                    key={cIdx}
                    className="font-display font-extrabold text-xl sm:text-2xl text-[#64748B] px-0.5"
                  >
                    {ch}
                  </span>
                );
              }
              const sIdx = letterSlotIdx++;
              const filled = typedSlots[sIdx];
              return (
                <span
                  key={cIdx}
                  className={cn(
                    'w-9 h-11 sm:w-11 sm:h-12 rounded-xl border-2 flex items-center justify-center font-display font-extrabold text-xl sm:text-2xl transition-all',
                    status === 'correct'
                      ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534]'
                      : status === 'wrong'
                        ? 'bg-[#FEF2F2] border-[#EF4444] text-[#B91C1C]'
                        : filled
                          ? 'bg-[#E0F2FE] border-[#1CB0F6] text-[#0369A1]'
                          : 'bg-white border-dashed border-[#94A3B8] text-transparent'
                  )}
                >
                  {filled ? filled.char : '_'}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* Feedback Strip */}
      {status === 'correct' && (
        <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-display font-extrabold text-base sm:text-lg text-[#166534] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#58CC02]" />
            Chính xác! &ldquo;{current.word}&rdquo; ✨
          </p>
          <KidButton variant="success" size="sm" onClick={handleNext}>
            {index + 1 >= items.length ? 'Hoàn thành 🎉' : 'Từ tiếp theo'}
            <ArrowRight className="w-4 h-4" />
          </KidButton>
        </div>
      )}

      {status === 'wrong' && (
        <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#FDBA74] px-4 py-2.5 text-center">
          <p className="text-sm font-extrabold text-[#C2410C]">
            Gần đúng rồi bé ơi! Thử bấm <strong>Xóa chữ</strong> hoặc <strong>Gợi ý 1 chữ cái</strong> nhé 💪
          </p>
        </div>
      )}

      {/* Shuffled Letter Tile Bank */}
      {status !== 'correct' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {tiles.map((tile) => (
              <button
                key={tile.uid}
                type="button"
                disabled={tile.used}
                onClick={() => handleTapTile(tile)}
                className={cn(
                  'min-w-[46px] min-h-[48px] px-3 rounded-2xl font-display font-extrabold text-xl border-b-4 transition-all cursor-pointer active:translate-y-[2px]',
                  tile.used
                    ? 'bg-[#F1F5F9] text-[#CBD5E1] border-[#E2E8F0] cursor-not-allowed'
                    : 'bg-white text-[#1E293B] border-[#CBD5E1] border-2 hover:border-[#1CB0F6] hover:bg-[#F0F9FF]'
                )}
              >
                {tile.char}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleBackspace}
              disabled={typedSlots.length === 0}
              className="min-h-[42px] px-3.5 rounded-xl border-2 border-[#E6ECF5] bg-white hover:bg-[#F8FAFC] disabled:opacity-40 font-display font-bold text-sm text-[#475569] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Delete className="w-4 h-4" /> Xóa chữ cuối
            </button>

            <button
              type="button"
              onClick={handleClearWord}
              disabled={typedSlots.length === 0}
              className="min-h-[42px] px-3.5 rounded-xl border-2 border-[#E6ECF5] bg-white hover:bg-[#F8FAFC] disabled:opacity-40 font-display font-bold text-sm text-[#475569] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Xóa hết
            </button>

            <button
              type="button"
              onClick={handleHint}
              className="min-h-[42px] px-3.5 rounded-xl border-2 border-[#FDE047] bg-[#FEFCE8] hover:bg-[#FEF08A] font-display font-extrabold text-sm text-[#854D0E] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4" /> Gợi ý 1 chữ cái
            </button>
          </div>
          <p className="text-center text-xs font-semibold text-[#94A3B8] hidden sm:block">
            <Sparkles className="w-3.5 h-3.5 inline mr-1" />
            Mẹo trên máy tính: Bé có thể gõ trực tiếp chữ cái trên bàn phím và nhấn Enter khi đúng!
          </p>
        </div>
      )}
    </SurfaceCard>
  );
}
