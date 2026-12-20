'use client';

import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, Eye, RotateCcw, Sparkles, Volume2, X } from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

interface WheelSlice {
  label: string;
  shortLabel: string;
  points: number;
  kind: 'points' | 'double' | 'steal' | 'skip';
  color: string;
}

const SLICES: WheelSlice[] = [
  { label: '+10 điểm', shortLabel: '+10', points: 10, kind: 'points', color: '#1CB0F6' },
  { label: '+20 điểm', shortLabel: '+20', points: 20, kind: 'points', color: '#58CC02' },
  { label: '⭐ +50 Siêu Sao!', shortLabel: '+50 ⭐', points: 50, kind: 'points', color: '#FFC800' },
  { label: '😅 Mất lượt vui!', shortLabel: 'Mất lượt', points: 0, kind: 'skip', color: '#94A3B8' },
  { label: '+15 điểm', shortLabel: '+15', points: 15, kind: 'points', color: '#FF8A3D' },
  { label: '🍀 Nhân đôi (x2)!', shortLabel: 'x2 🍀', points: 0, kind: 'double', color: '#8B5CF6' },
  { label: '+30 điểm', shortLabel: '+30', points: 30, kind: 'points', color: '#EC4899' },
  { label: '🎁 Lấy 10đ đội dẫn đầu!', shortLabel: 'Cướp 10đ', points: 10, kind: 'steal', color: '#14B8A6' },
];

const TEAMS = [
  { name: 'Tổ 1', emoji: '🔵', color: 'border-[#1CB0F6] bg-[#EFF6FF] text-[#0369A1]' },
  { name: 'Tổ 2', emoji: '🟠', color: 'border-[#FF8A3D] bg-[#FFF7ED] text-[#C2410C]' },
  { name: 'Tổ 3', emoji: '🟢', color: 'border-[#58CC02] bg-[#ECFDDF] text-[#15803D]' },
  { name: 'Tổ 4', emoji: '🟣', color: 'border-[#8B5CF6] bg-[#F5F3FF] text-[#6D28D9]' },
];

interface ChallengePrompt {
  id: string;
  typeLabel: string;
  promptVi: string;
  imageUrl?: string;
  audioUrl?: string;
  questionText?: string;
  answerText: string;
  extraVi?: string;
}

export function LuckyWheelGame({ unit }: { unit: UnitData }) {
  const [teamCount, setTeamCount] = useState<2 | 4>(4);
  const [activeTeam, setActiveTeam] = useState(0);
  const [scores, setScores] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [landedSlice, setLandedSlice] = useState<WheelSlice | null>(null);
  const [activePrompt, setActivePrompt] = useState<ChallengePrompt | null>(null);
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [promptCursor, setPromptCursor] = useState(0);

  // Build rich challenge deck from Unit vocab + patterns + exercises
  const prompts = useMemo<ChallengePrompt[]>(() => {
    const list: ChallengePrompt[] = [];
    for (const v of unit.vocab) {
      list.push({
        id: `v-${v.id}`,
        typeLabel: '🖼️ Nhìn tranh đọc từ tiếng Anh',
        promptVi: 'Nhìn bức tranh và đọc to từ/cụm từ tiếng Anh đúng!',
        imageUrl: v.imageUrl,
        audioUrl: v.audioUrl,
        answerText: v.word,
        extraVi: `${v.ipa} • ${v.meaningVi}`,
      });
    }
    for (const p of unit.patterns) {
      for (const opt of (p.slots[0]?.options ?? []).slice(0, 2)) {
        list.push({
          id: `p-${p.id}-${opt.id}`,
          typeLabel: '💬 Trả lời câu hỏi theo tranh',
          promptVi: 'Nghe / đọc câu hỏi và trả lời đầy đủ bằng tiếng Anh!',
          imageUrl: opt.imageUrl,
          audioUrl: opt.questionAudioUrl ?? opt.audioUrl,
          questionText: opt.questionEn ?? p.questionTemplate,
          answerText: opt.answerEn ?? p.answerTemplate,
          extraVi: opt.vi,
        });
      }
    }
    return list;
  }, [unit]);

  const handleSpin = () => {
    if (spinning) return;
    audioManager.playSfx('pop');
    setSpinning(true);
    setLandedSlice(null);
    setActivePrompt(null);
    setRevealAnswer(false);

    const targetSliceIdx = Math.floor(Math.random() * SLICES.length);
    const sliceAngle = 360 / SLICES.length;
    // Pointer is at top (0 deg). To land slice center under top pointer:
    const centerDeg = targetSliceIdx * sliceAngle + sliceAngle / 2;
    const desiredFinalMod = (360 - centerDeg) % 360;
    const currentMod = rotation % 360;
    const delta = ((desiredFinalMod - currentMod + 360) % 360) + 360 * 5;
    setRotation((prev) => prev + delta);

    window.setTimeout(() => {
      const slice = SLICES[targetSliceIdx];
      setSpinning(false);
      setLandedSlice(slice);

      if (slice.kind === 'skip') {
        audioManager.playSfx('wrong');
      } else {
        audioManager.playSfx('correct');
        const nextP = prompts[promptCursor % prompts.length];
        setPromptCursor((c) => c + 1);
        setActivePrompt(nextP ?? null);
      }
    }, 3100);
  };

  const nextTeamTurn = () => {
    setActiveTeam((t) => (t + 1) % teamCount);
    setLandedSlice(null);
    setActivePrompt(null);
    setRevealAnswer(false);
  };

  const handleAwardCorrect = () => {
    if (!landedSlice) return;
    audioManager.playSfx('celebrate');
    void confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });

    setScores((prev) => {
      const next = [...prev] as [number, number, number, number];
      if (landedSlice.kind === 'points') {
        next[activeTeam] += landedSlice.points;
      } else if (landedSlice.kind === 'double') {
        next[activeTeam] = Math.max(20, next[activeTeam] * 2);
      } else if (landedSlice.kind === 'steal') {
        // Find highest scoring OTHER team
        let leaderIdx = -1;
        let maxVal = 0;
        for (let i = 0; i < teamCount; i++) {
          if (i !== activeTeam && next[i] > maxVal) {
            maxVal = next[i];
            leaderIdx = i;
          }
        }
        if (leaderIdx >= 0) {
          const stolen = Math.min(10, next[leaderIdx]);
          next[leaderIdx] -= stolen;
          next[activeTeam] += stolen;
        } else {
          next[activeTeam] += 15;
        }
      }
      return next;
    });
    nextTeamTurn();
  };

  const sliceAngle = 360 / SLICES.length;

  return (
    <div className="space-y-4">
      {/* Team Scoreboard Header */}
      <SurfaceCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display font-extrabold text-lg text-[#1E293B]">
              🎡 Vòng quay May mắn • Unit {unit.number}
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
                    teamCount === cnt ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
                  )}
                >
                  {cnt} Tổ
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setScores([0, 0, 0, 0]);
              setActiveTeam(0);
              setLandedSlice(null);
              setActivePrompt(null);
            }}
            className="text-xs font-extrabold text-[#64748B] hover:text-[#1E293B] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Chơi lại từ 0đ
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
                  isTurn ? `${t.color} ring-4 ring-[#FFC800]/60 scale-[1.02]` : 'bg-white border-[#E6ECF5] opacity-80'
                )}
              >
                <p className="font-display font-extrabold text-sm sm:text-base">
                  {t.emoji} {t.name} {isTurn && '👈 Lượt'}
                </p>
                <p className="font-display font-extrabold text-3xl text-[#1E293B] mt-0.5">
                  {scores[idx]}
                </p>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Wheel + Active Challenge Side-by-Side on Projector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left: SVG 60fps Spinning Wheel */}
        <SurfaceCard className="lg:col-span-5 flex flex-col items-center justify-center gap-4 p-6">
          <div className="relative w-64 h-64 sm:w-80 sm:h-80">
            {/* Top Pointer Triangle */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[14px] border-r-[14px] border-t-[26px] border-l-transparent border-r-transparent border-t-[#E11D48] drop-shadow" />

            <svg
              viewBox="0 0 200 200"
              className="w-full h-full drop-shadow-md"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
              }}
            >
              {SLICES.map((s, i) => {
                const startRad = ((i * sliceAngle - 90) * Math.PI) / 180;
                const endRad = (((i + 1) * sliceAngle - 90) * Math.PI) / 180;
                const x1 = 100 + 96 * Math.cos(startRad);
                const y1 = 100 + 96 * Math.sin(startRad);
                const x2 = 100 + 96 * Math.cos(endRad);
                const y2 = 100 + 96 * Math.sin(endRad);
                const midAngle = i * sliceAngle + sliceAngle / 2;
                return (
                  <g key={i}>
                    <path
                      d={`M100,100 L${x1},${y1} A96,96 0 0,1 ${x2},${y2} Z`}
                      fill={s.color}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <text
                      x="100"
                      y="32"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="800"
                      textAnchor="middle"
                      transform={`rotate(${midAngle} 100 100)`}
                    >
                      {s.shortLabel}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="20" fill="#FFFFFF" stroke="#1E293B" strokeWidth="4" />
              <text x="100" y="105" textAnchor="middle" fontSize="14">
                🎯
              </text>
            </svg>
          </div>

          <KidButton
            variant="gold"
            size="lg"
            disabled={spinning}
            onClick={handleSpin}
            className="w-full max-w-xs"
          >
            <Sparkles className="w-5 h-5" />{' '}
            {spinning ? 'Đang quay...' : `Quay cho ${TEAMS[activeTeam].name}!`}
          </KidButton>
        </SurfaceCard>

        {/* Right: Challenge Card */}
        <SurfaceCard className="lg:col-span-7 p-5 sm:p-6 min-h-[340px] flex flex-col justify-center">
          {!landedSlice ? (
            <div className="text-center space-y-3 py-8">
              <div className="text-5xl">🎡</div>
              <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                Lượt của {TEAMS[activeTeam].emoji} {TEAMS[activeTeam].name}!
              </h3>
              <p className="text-base font-semibold text-[#64748B] max-w-md mx-auto">
                Bấm nút <strong>Quay</strong> để nhận ô điểm may mắn, sau đó trả lời đúng câu hỏi
                của Unit {unit.number} để ghi điểm cho tổ mình nhé!
              </p>
            </div>
          ) : landedSlice.kind === 'skip' ? (
            <div className="text-center space-y-4 py-8">
              <div className="text-6xl">😅</div>
              <h3 className="font-display font-extrabold text-3xl text-[#64748B]">
                Ôi! Mất lượt vui mất rồi!
              </h3>
              <p className="text-base font-bold text-[#64748B]">
                Không sao nhé {TEAMS[activeTeam].name}, nhường lượt cho tổ tiếp theo nào!
              </p>
              <KidButton variant="primary" size="md" onClick={nextTeamTurn}>
                Chuyển lượt sang Tổ tiếp theo →
              </KidButton>
            </div>
          ) : (
            activePrompt && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3.5 py-1 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-extrabold text-base text-[#B45309]">
                    🎁 Phần thưởng: {landedSlice.label}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-[#1CB0F6]">
                    {activePrompt.typeLabel}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  {activePrompt.imageUrl && (
                    <div className="sm:col-span-5 aspect-[4/3] rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-2">
                      <img
                        src={getMediaUrl(activePrompt.imageUrl)}
                        alt="Challenge prompt"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-7 space-y-3">
                    <p className="font-display font-bold text-base text-[#475569]">
                      {activePrompt.promptVi}
                    </p>
                    {activePrompt.questionText && (
                      <p className="font-display font-extrabold text-2xl text-[#0369A1]">
                        ❓ {activePrompt.questionText}
                      </p>
                    )}

                    {activePrompt.audioUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          void audioManager.playClip(activePrompt.audioUrl!, {
                            fallbackText: activePrompt.questionText ?? activePrompt.answerText,
                          })
                        }
                        className="min-h-[44px] px-4 rounded-xl bg-[#EFF6FF] border-2 border-[#BAE6FD] text-[#0284C7] font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" /> Nghe gợi ý SGK
                      </button>
                    )}

                    {revealAnswer ? (
                      <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] p-3.5">
                        <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#166534]">
                          ✅ {activePrompt.answerText}
                        </p>
                        {activePrompt.extraVi && (
                          <p className="text-sm font-bold text-[#15803D] mt-0.5">
                            {activePrompt.extraVi}
                          </p>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevealAnswer(true)}
                        className="min-h-[46px] px-4 rounded-xl bg-[#F5F3FF] border-2 border-[#DDD6FE] text-[#6D28D9] font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-4 h-4" /> Mở đáp án để kiểm tra
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2 border-t-2 border-[#F1F5F9]">
                  <KidButton variant="success" size="md" className="flex-1" onClick={handleAwardCorrect}>
                    <Check className="w-5 h-5" /> Đúng! Cộng cho {TEAMS[activeTeam].name}
                  </KidButton>
                  <KidButton
                    variant="ghost"
                    size="md"
                    onClick={() => {
                      audioManager.playSfx('wrong');
                      nextTeamTurn();
                    }}
                  >
                    <X className="w-5 h-5" /> Chưa đúng (Đổi lượt)
                  </KidButton>
                </div>
              </div>
            )
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
