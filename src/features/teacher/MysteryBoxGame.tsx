'use client';

import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, Eye, Gift, RotateCcw, Volume2, X } from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

interface MysteryTile {
  boxNum: number;
  kind: 'question' | 'bonus' | 'swap';
  points: number;
  titleVi: string;
  imageUrl?: string;
  audioUrl?: string;
  questionText?: string;
  answerText?: string;
  extraVi?: string;
}

const TEAMS = [
  { name: 'Tổ 1', emoji: '🔵', style: 'border-[#1CB0F6] bg-[#EFF6FF] text-[#0369A1]' },
  { name: 'Tổ 2', emoji: '🟠', style: 'border-[#FF8A3D] bg-[#FFF7ED] text-[#C2410C]' },
  { name: 'Tổ 3', emoji: '🟢', style: 'border-[#58CC02] bg-[#ECFDDF] text-[#15803D]' },
  { name: 'Tổ 4', emoji: '🟣', style: 'border-[#8B5CF6] bg-[#F5F3FF] text-[#6D28D9]' },
];

const BOX_COLORS = [
  'from-[#38BDF8] to-[#0284C7] border-[#0369A1]',
  'from-[#4ADE80] to-[#16A34A] border-[#15803D]',
  'from-[#FB923C] to-[#EA580C] border-[#C2410C]',
  'from-[#A78BFA] to-[#7C3AED] border-[#6D28D9]',
  'from-[#F472B6] to-[#DB2777] border-[#9D174D]',
  'from-[#FBBF24] to-[#D97706] border-[#B45309]',
];

function build12Boxes(unit: UnitData, seed: number): MysteryTile[] {
  const pool: Array<Omit<MysteryTile, 'boxNum'>> = [];

  for (const v of unit.vocab.slice(0, 6)) {
    pool.push({
      kind: 'question',
      points: 15,
      titleVi: '🖼️ Nhìn tranh nói từ tiếng Anh',
      imageUrl: v.imageUrl,
      audioUrl: v.audioUrl,
      answerText: v.word,
      extraVi: `${v.ipa} • ${v.meaningVi}`,
    });
  }

  for (const p of unit.patterns) {
    for (const opt of (p.slots[0]?.options ?? []).slice(0, 2)) {
      pool.push({
        kind: 'question',
        points: 20,
        titleVi: '💬 Trả lời mẫu câu chuẩn SGK',
        imageUrl: opt.imageUrl,
        audioUrl: opt.questionAudioUrl ?? opt.audioUrl,
        questionText: opt.questionEn ?? p.questionTemplate,
        answerText: opt.answerEn ?? p.answerTemplate,
        extraVi: opt.vi,
      });
    }
  }

  // Add 2 surprise fun boxes!
  pool.push({
    kind: 'bonus',
    points: 25,
    titleVi: '🎁 HỘP QUÀ BÍ MẬT! Tặng ngay +25 điểm miễn phí!',
  });
  pool.push({
    kind: 'swap',
    points: 15,
    titleVi: '⚡ PHÉP THUẬT ĐỔI ĐIỂM! Cộng +15đ & cả lớp vỗ tay!',
  });

  // Deterministic-yet-reshuffleable order
  const trimmed = pool.slice(0, 12);
  for (let i = trimmed.length - 1; i > 0; i--) {
    const j = Math.floor(((i + 1) * (seed * 17 + 13) * 31) % (i + 1));
    [trimmed[i], trimmed[j]] = [trimmed[j], trimmed[i]];
  }

  return trimmed.map((item, idx) => ({ ...item, boxNum: idx + 1 }));
}

export function MysteryBoxGame({ unit }: { unit: UnitData }) {
  const [teamCount, setTeamCount] = useState<2 | 4>(4);
  const [activeTeam, setActiveTeam] = useState(0);
  const [scores, setScores] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [seed, setSeed] = useState(1);
  const [openedBoxes, setOpenedBoxes] = useState<number[]>([]);
  const [activeTile, setActiveTile] = useState<MysteryTile | null>(null);
  const [revealed, setRevealed] = useState(false);

  const tiles = useMemo(() => build12Boxes(unit, seed), [unit, seed]);

  const handleOpenBox = (tile: MysteryTile) => {
    if (openedBoxes.includes(tile.boxNum)) return;
    audioManager.playSfx('pop');
    setActiveTile(tile);
    setRevealed(false);
  };

  const finishBox = (awarded: boolean) => {
    if (!activeTile) return;
    if (awarded) {
      audioManager.playSfx('celebrate');
      void confetti({ particleCount: 65, spread: 60, origin: { y: 0.65 } });
      setScores((prev) => {
        const next = [...prev] as [number, number, number, number];
        next[activeTeam] += activeTile.points;
        return next;
      });
    } else {
      audioManager.playSfx('wrong');
    }

    setOpenedBoxes((prev) => [...prev, activeTile.boxNum]);
    setActiveTile(null);
    setRevealed(false);
    setActiveTeam((t) => (t + 1) % teamCount);
  };

  const resetGame = () => {
    setSeed((s) => s + 1);
    setOpenedBoxes([]);
    setScores([0, 0, 0, 0]);
    setActiveTeam(0);
    setActiveTile(null);
    setRevealed(false);
  };

  const allDone = openedBoxes.length >= tiles.length;

  return (
    <div className="space-y-4">
      {/* Header & Scoreboard */}
      <SurfaceCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display font-extrabold text-lg text-[#1E293B]">
              🎁 Lật 12 Ô số Bí mật • Unit {unit.number}
            </span>
            <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-xl border border-[#E2E8F0]">
              {([2, 4] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setTeamCount(cnt);
                    setActiveTeam(0);
                  }}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer',
                    teamCount === cnt ? 'bg-[#FF8A3D] text-white' : 'text-[#64748B]'
                  )}
                >
                  {cnt} Tổ
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={resetGame}
            className="text-xs font-extrabold text-[#64748B] hover:text-[#1E293B] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Trộn lại 12 ô
          </button>
        </div>

        <div className={cn('grid gap-2.5', teamCount === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4')}>
          {TEAMS.slice(0, teamCount).map((t, idx) => {
            const isTurn = idx === activeTeam;
            return (
              <button
                key={t.name}
                type="button"
                onClick={() => setActiveTeam(idx)}
                className={cn(
                  'rounded-2xl border-2 p-3 text-center transition-all cursor-pointer',
                  isTurn ? `${t.style} ring-4 ring-[#FFC800]/60 scale-[1.02]` : 'bg-white border-[#E6ECF5] opacity-80'
                )}
              >
                <p className="font-display font-extrabold text-sm sm:text-base">
                  {t.emoji} {t.name} {isTurn && '👈 Chọn ô'}
                </p>
                <p className="font-display font-extrabold text-3xl text-[#1E293B] mt-0.5">
                  {scores[idx]}
                </p>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {/* 12 Mystery Boxes Grid */}
      {allDone ? (
        <SurfaceCard className="text-center p-8 space-y-4 bg-gradient-to-b from-[#FEFCE8] to-white border-[#FDE047]">
          <div className="text-6xl">🏆</div>
          <h3 className="font-display font-extrabold text-3xl text-[#1E293B]">
            Đã mở hết 12 Ô số Bí mật!
          </h3>
          <p className="text-lg font-bold text-[#475569]">
            Chúc mừng cả lớp đã ôn cực sôi nổi Unit {unit.number}: {unit.titleEn}!
          </p>
          <KidButton variant="gold" size="lg" onClick={resetGame}>
            <RotateCcw className="w-5 h-5" /> Chơi ván mới
          </KidButton>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4">
          {tiles.map((tile, idx) => {
            const opened = openedBoxes.includes(tile.boxNum);
            const color = BOX_COLORS[idx % BOX_COLORS.length];
            return (
              <button
                key={tile.boxNum}
                type="button"
                disabled={opened}
                onClick={() => handleOpenBox(tile)}
                className={cn(
                  'aspect-[4/3] rounded-3xl border-b-[6px] flex flex-col items-center justify-center gap-1 transition-all select-none',
                  opened
                    ? 'bg-[#F1F5F9] border-[#CBD5E1] text-[#94A3B8] cursor-default opacity-50'
                    : `bg-gradient-to-br ${color} text-white shadow-md hover:scale-105 active:translate-y-[3px] cursor-pointer`
                )}
              >
                <span className="font-display font-extrabold text-4xl sm:text-5xl drop-shadow-xs">
                  {opened ? '✓' : tile.boxNum}
                </span>
                {!opened && (
                  <span className="text-xs font-extrabold uppercase tracking-wider opacity-90">
                    Mở ô
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Opened Mystery Box Modal */}
      {activeTile && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <SurfaceCard className="w-full max-w-2xl p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <span className="px-4 py-1 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-extrabold text-base text-[#B45309]">
                Ô số #{activeTile.boxNum} • +{activeTile.points} điểm cho {TEAMS[activeTeam].name}
              </span>
              <button
                type="button"
                onClick={() => setActiveTile(null)}
                className="w-10 h-10 rounded-xl bg-[#F1F5F9] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeTile.kind !== 'question' ? (
              <div className="text-center space-y-4 py-6">
                <div className="w-20 h-20 rounded-3xl bg-[#FEFCE8] border-2 border-[#FDE047] flex items-center justify-center mx-auto">
                  <Gift className="w-11 h-11 text-[#E0A800]" />
                </div>
                <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
                  {activeTile.titleVi}
                </h3>
                <KidButton variant="gold" size="lg" onClick={() => finishBox(true)}>
                  🎉 Nhận ngay +{activeTile.points} điểm!
                </KidButton>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="font-display font-extrabold text-lg text-[#0284C7]">
                  {activeTile.titleVi}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  {activeTile.imageUrl && (
                    <div className="sm:col-span-5 aspect-[4/3] rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-2">
                      <img
                        src={getMediaUrl(activeTile.imageUrl)}
                        alt="Mystery prompt"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-7 space-y-3">
                    {activeTile.questionText && (
                      <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
                        ❓ {activeTile.questionText}
                      </p>
                    )}

                    {activeTile.audioUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          void audioManager.playClip(activeTile.audioUrl!, {
                            fallbackText: activeTile.questionText ?? activeTile.answerText,
                          })
                        }
                        className="min-h-[46px] px-4 rounded-xl bg-[#EFF6FF] border-2 border-[#BAE6FD] text-[#0284C7] font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-5 h-5" /> Phát giọng SGK
                      </button>
                    )}

                    {revealed ? (
                      <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] p-4">
                        <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#166534]">
                          ✅ {activeTile.answerText}
                        </p>
                        {activeTile.extraVi && (
                          <p className="text-sm font-bold text-[#15803D] mt-0.5">
                            {activeTile.extraVi}
                          </p>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevealed(true)}
                        className="min-h-[48px] px-4 rounded-xl bg-[#F5F3FF] border-2 border-[#DDD6FE] text-[#6D28D9] font-display font-extrabold text-base inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-5 h-5" /> Mở đáp án chốt
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2 border-t-2 border-[#F1F5F9]">
                  <KidButton
                    variant="success"
                    size="lg"
                    className="flex-1"
                    onClick={() => finishBox(true)}
                  >
                    <Check className="w-5 h-5" /> Đúng! +{activeTile.points}đ cho {TEAMS[activeTeam].name}
                  </KidButton>
                  <KidButton variant="ghost" size="lg" onClick={() => finishBox(false)}>
                    <X className="w-5 h-5" /> Sai (0đ)
                  </KidButton>
                </div>
              </div>
            )}
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}
