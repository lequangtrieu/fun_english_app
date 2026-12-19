'use client';

import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Coins, Flame, RotateCcw, Volume2 } from 'lucide-react';
import type { VocabItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { MascotCompanion } from '@/components/gamification/MascotCompanion';
import { cn } from '@/lib/cn';

const BALLOON_STYLES = [
  'from-[#38BDF8] to-[#0284C7] border-[#0369A1]',
  'from-[#FB7185] to-[#E11D48] border-[#BE123C]',
  'from-[#FBBF24] to-[#D97706] border-[#B45309]',
  'from-[#A78BFA] to-[#7C3AED] border-[#6D28D9]',
  'from-[#4ADE80] to-[#16A34A] border-[#15803D]',
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function WordPopGame({
  items,
  unitLabel,
  onBack,
}: {
  items: VocabItem[];
  unitLabel: string;
  onBack?: () => void;
}) {
  const { recordMiniGameWin } = useProgressStore();
  const [queue, setQueue] = useState<VocabItem[]>(() => shuffleArray(items));
  const [roundIdx, setRoundIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [poppedCorrect, setPoppedCorrect] = useState(false);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const target = queue[roundIdx];

  // Build 4 floating balloons for current round (target + 3 distractors)
  const balloons = useMemo(() => {
    if (!target) return [];
    const distractors = shuffleArray(items.filter((v) => v.id !== target.id)).slice(0, 3);
    return shuffleArray([target, ...distractors]);
  }, [items, target]);

  // Preload & auto-play target audio gently on round start (works immediately after user tap!)
  useEffect(() => {
    if (!target || won) return;
    audioManager.preload(target.audioUrl);
    const next = queue[roundIdx + 1];
    if (next) audioManager.preload(next.audioUrl);
    if (roundIdx > 0) {
      void audioManager.playClip(target.audioUrl, { fallbackText: target.word });
    }
  }, [target, roundIdx, queue, won]);

  const handleRestart = () => {
    const nextQ = shuffleArray(items);
    setQueue(nextQ);
    setRoundIdx(0);
    setCombo(0);
    setPoppedCorrect(false);
    setWrongId(null);
    setWon(false);
    if (nextQ[0]) {
      void audioManager.playClip(nextQ[0].audioUrl, { fallbackText: nextQ[0].word });
    }
  };

  const handleTapBalloon = (v: VocabItem) => {
    if (!target || poppedCorrect || won) return;

    if (v.id === target.id) {
      audioManager.playSfx('correct');
      setPoppedCorrect(true);
      setWrongId(null);
      setCombo((c) => c + 1);

      window.setTimeout(() => {
        if (roundIdx + 1 >= queue.length) {
          setWon(true);
          recordMiniGameWin('wordpop', 15);
          audioManager.playSfx('celebrate');
          void confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 } });
        } else {
          setPoppedCorrect(false);
          setRoundIdx((i) => i + 1);
        }
      }, 950);
    } else {
      // Gentle feedback — zero heart loss!
      audioManager.playSfx('wrong');
      setCombo(0);
      setWrongId(v.id);
      void audioManager.playClip(target.audioUrl, { fallbackText: target.word });
      window.setTimeout(() => setWrongId(null), 500);
    }
  };

  const pct = won ? 100 : Math.round((roundIdx / Math.max(1, queue.length)) * 100);

  return (
    <div className="space-y-4">
      <SurfaceCard className="p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
            🫧 Bong bóng Từ vựng • {unitLabel}
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] font-display font-extrabold text-sm text-[#EA580C]">
              <Flame className="w-4 h-4 fill-[#FF8A3D]" /> {combo}
            </span>
            <button
              type="button"
              onClick={handleRestart}
              className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-[#E6ECF5] flex items-center justify-center text-[#475569] cursor-pointer"
              title="Chơi lại"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
        <ProgressBar value={pct} color="sky" label={`Vòng ${Math.min(roundIdx + 1, queue.length)}/${queue.length}`} />
      </SurfaceCard>

      {won ? (
        <SurfaceCard className="text-center p-6 sm:p-8 space-y-5 bg-gradient-to-b from-[#EFF6FF] via-white to-[#ECFDDF] border-[#BAE6FD]">
          <div className="flex justify-center">
            <MascotCompanion
              mood="celebrate"
              size="lg"
              message={`Xạ thủ bong bóng siêu đỉnh! Con nghe đúng toàn bộ ${queue.length}/${queue.length} từ vựng chuẩn SGK!`}
            />
          </div>
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-extrabold text-lg text-[#B45309]">
            <Coins className="w-5 h-5 text-[#E0A800]" /> +15 Xu Đổi Quà
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <KidButton variant="primary" size="md" onClick={handleRestart}>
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
        target && (
          <SurfaceCard className="p-4 sm:p-6 bg-gradient-to-b from-[#E0F2FE] via-[#F0F9FF] to-white border-[#BAE6FD] space-y-5 overflow-hidden">
            {/* Big Audio Prompt Button */}
            <div className="text-center space-y-2">
              <p className="font-display font-bold text-sm sm:text-base text-[#0369A1]">
                🎧 Bấm nghe rồi chạm làm vỡ quả bóng bay mang từ đúng nhé!
              </p>
              <KidButton
                variant="primary"
                size="lg"
                onClick={() => void audioManager.playClip(target.audioUrl, { fallbackText: target.word })}
              >
                <Volume2 className="w-6 h-6" /> Nghe từ cần tìm
              </KidButton>
            </div>

            {/* Popped Correct Flash Reveal */}
            {poppedCorrect ? (
              <div className="max-w-xs mx-auto rounded-3xl bg-white border-4 border-[#58CC02] p-4 text-center space-y-2 shadow-md motion-safe:animate-bounce">
                <img
                  src={getMediaUrl(target.imageUrl)}
                  alt={target.word}
                  className="w-32 h-24 object-contain mx-auto rounded-xl"
                />
                <p className="font-display font-extrabold text-2xl text-[#16A34A]">
                  💥 {target.word}!
                </p>
                <p className="text-sm font-bold text-[#475569]">{target.meaningVi}</p>
              </div>
            ) : (
              /* Smooth 60fps Floating Balloons Grid */
              <div className="grid grid-cols-2 gap-4 sm:gap-6 py-3 max-w-xl mx-auto">
                {balloons.map((b, idx) => {
                  const style = BALLOON_STYLES[(idx + roundIdx) % BALLOON_STYLES.length];
                  const isWrong = wrongId === b.id;
                  return (
                    <button
                      key={`${roundIdx}-${b.id}`}
                      type="button"
                      onClick={() => handleTapBalloon(b)}
                      style={{ animationDelay: `${idx * 180}ms` }}
                      className={cn(
                        'relative min-h-[124px] sm:min-h-[144px] px-4 py-5 rounded-[46%_46%_44%_44%] bg-gradient-to-b border-b-[6px] text-white shadow-md flex flex-col items-center justify-center text-center cursor-pointer transition-transform active:scale-90',
                        style,
                        isWrong ? 'opacity-60 scale-95 ring-4 ring-[#FF5C6C]' : 'hover:scale-105'
                      )}
                    >
                      {/* Gloss highlight */}
                      <span className="absolute top-3 left-5 w-4 h-7 rounded-full bg-white/35 rotate-[-20deg]" />
                      <span className="font-display font-extrabold text-lg sm:text-2xl leading-tight drop-shadow-xs">
                        {b.word}
                      </span>
                      {/* Balloon knot */}
                      <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-inherit" />
                    </button>
                  );
                })}
              </div>
            )}
          </SurfaceCard>
        )
      )}
    </div>
  );
}
