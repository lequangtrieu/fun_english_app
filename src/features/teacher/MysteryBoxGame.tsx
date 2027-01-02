'use client';

import React, { useCallback, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Eye,
  Gift,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Timer,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { MockExamData, UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ClassroomTimerBar } from '@/features/classroom/ClassroomTimerBar';
import { useTeacherSession } from './useTeacherSession';
import { TEAM_CONFIGS, TeamScoreboardBar } from './shared/TeamScoreboardBar';
import { TeacherFullscreenShell } from './shared/TeacherFullscreenShell';
import { TeacherScopeSelector } from './shared/TeacherScopeSelector';
import {
  buildMultiUnitQuestionPool,
  createDefaultGameScope,
  mulberry32,
  resolveScopeExams,
  resolveScopeUnits,
  seededShuffle,
  type GameScopeConfig,
} from './shared/unitQuestionPool';
import { cn } from '@/lib/cn';

interface MysteryTile {
  boxNum: number;
  kind: 'question' | 'bonus' | 'extra_turn';
  unitLabel?: string;
  points: number;
  titleVi: string;
  imageUrl?: string;
  audioUrl?: string;
  questionText?: string;
  answerText?: string;
  extraVi?: string;
}

const BOX_COLORS = [
  'from-[#38BDF8] to-[#0284C7] border-[#0369A1]',
  'from-[#4ADE80] to-[#16A34A] border-[#15803D]',
  'from-[#FB923C] to-[#EA580C] border-[#C2410C]',
  'from-[#A78BFA] to-[#7C3AED] border-[#6D28D9]',
  'from-[#F472B6] to-[#DB2777] border-[#9D174D]',
  'from-[#FBBF24] to-[#D97706] border-[#B45309]',
];

function build12Boxes(
  units: readonly UnitData[],
  examPapers: readonly MockExamData[],
  scope: GameScopeConfig,
  seed: number
): MysteryTile[] {
  const unitHash = units.reduce((acc, u, idx) => acc + u.number * (idx + 17), 0);
  const rng = mulberry32(
    seed * 9973 + unitHash * 313 + (scope.lessonScope === 'all' ? 7 : scope.lessonScope * 41)
  );

  const questions = buildMultiUnitQuestionPool(units, {
    lessonScope: scope.mode === 'current_unit' ? scope.lessonScope : 'all',
    seed,
    sources: ['vocab', 'pattern', 'exercise', 'exam'],
    examPapers,
    includeAllFastExerciseKinds: false,
    limit: 10,
    padToCount: 10,
  });

  const pool: Array<Omit<MysteryTile, 'boxNum'>> = questions.map((q) => ({
    kind: 'question',
    unitLabel: q.unitLabel,
    points: q.points,
    titleVi: q.titleVi,
    imageUrl: q.imageUrl,
    audioUrl: q.audioUrl,
    questionText: q.questionText,
    answerText: q.answerText,
    extraVi: q.extraVi,
  }));

  // 2 ô bất ngờ rõ nghĩa & có hiệu ứng thực sự
  pool.push({
    kind: 'bonus',
    points: 25,
    titleVi: '🎁 HỘP QUÀ BÍ MẬT! Tặng ngay +25 điểm miễn phí!',
  });
  pool.push({
    kind: 'extra_turn',
    points: 20,
    titleVi: '⭐ THƯỞNG KÉP! Tặng +20 điểm & được chọn thêm 1 ô nữa!',
  });

  const shuffled12 = seededShuffle(pool.slice(0, 12), rng);
  return shuffled12.map((item, idx) => ({ ...item, boxNum: idx + 1 }));
}

export function MysteryBoxGame({
  unit,
  allUnits,
  examPapers = [],
  onOpenNamePicker,
}: {
  unit: UnitData;
  allUnits: readonly UnitData[];
  examPapers?: readonly MockExamData[];
  onOpenNamePicker?: () => void;
}) {
  const { session, setTeamCount, adjustTeamScore, resetTeamScores } = useTeacherSession();
  const [scope, setScope] = useState<GameScopeConfig>(() => createDefaultGameScope(unit));
  const [activeTeam, setActiveTeam] = useState(0);
  const [seed, setSeed] = useState(1);
  const [openedBoxes, setOpenedBoxes] = useState<number[]>([]);
  const [activeTile, setActiveTile] = useState<MysteryTile | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTimer, setShowTimer] = useState(false);

  const safeActiveTeam = activeTeam % session.teamCount;
  const unitsList = useMemo(() => (allUnits && allUnits.length > 0 ? allUnits : [unit]), [allUnits, unit]);
  const resolvedUnits = useMemo(
    () => resolveScopeUnits(unitsList, unit, scope),
    [unitsList, unit, scope]
  );
  const resolvedExams = useMemo(
    () => resolveScopeExams(examPapers, resolvedUnits, scope),
    [examPapers, resolvedUnits, scope]
  );

  const totalPoolCount = useMemo(
    () =>
      buildMultiUnitQuestionPool(resolvedUnits, {
        lessonScope: scope.mode === 'current_unit' ? scope.lessonScope : 'all',
        seed: 1,
        sources: ['vocab', 'pattern', 'exercise', 'exam'],
        examPapers: resolvedExams,
        includeAllFastExerciseKinds: false,
      }).length,
    [resolvedUnits, resolvedExams, scope.mode, scope.lessonScope]
  );

  const tiles = useMemo(
    () => build12Boxes(resolvedUnits, resolvedExams, scope, seed),
    [resolvedUnits, resolvedExams, scope, seed]
  );

  const handleEscape = useCallback(() => {
    if (activeTile) {
      setActiveTile(null);
    } else if (isFullscreen) {
      setIsFullscreen(false);
    }
  }, [activeTile, isFullscreen]);

  const handleChangeScope = (next: GameScopeConfig) => {
    setScope(next);
    setOpenedBoxes([]);
    setActiveTile(null);
    setRevealed(false);
    setSeed((s) => s + 1);
  };

  const handleOpenBox = (tile: MysteryTile) => {
    if (openedBoxes.includes(tile.boxNum)) return;
    audioManager.playSfx('pop');
    setActiveTile(tile);
    setRevealed(false);
  };

  const finishBox = (awarded: boolean) => {
    if (!activeTile) return;
    const keepTurn = activeTile.kind === 'extra_turn' && awarded;

    if (awarded) {
      audioManager.playSfx('celebrate');
      void confetti({ particleCount: 65, spread: 60, origin: { y: 0.65 } });
      adjustTeamScore(safeActiveTeam, activeTile.points);
    } else {
      audioManager.playSfx('wrong');
    }

    setOpenedBoxes((prev) => [...prev, activeTile.boxNum]);
    setActiveTile(null);
    setRevealed(false);
    if (!keepTurn) {
      setActiveTeam((t) => (t + 1) % session.teamCount);
    }
  };

  const resetBoardOnly = () => {
    setSeed((s) => s + 1);
    setOpenedBoxes([]);
    setActiveTeam(0);
    setActiveTile(null);
    setRevealed(false);
  };

  const allDone = openedBoxes.length >= tiles.length;

  return (
    <TeacherFullscreenShell
      isFullscreen={isFullscreen}
      lockScroll={isFullscreen || Boolean(activeTile)}
      ariaLabel="12 Ô số Bí mật toàn màn hình"
      onEscape={handleEscape}
    >
      <div className={cn('space-y-3.5', isFullscreen && 'max-w-6xl w-full mx-auto my-auto')}>
        {/* Header & Scoreboard */}
        <SurfaceCard className="p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
                🎁 12 Ô số Bí mật
              </span>

              {/* Chọn 2 Tổ / 4 Tổ (đồng bộ với Chiếu bảng Pro) */}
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
                      session.teamCount === cnt ? 'bg-[#FF8A3D] text-white' : 'text-[#64748B]'
                    )}
                  >
                    {cnt} Tổ
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {onOpenNamePicker && (
                <button
                  type="button"
                  onClick={onOpenNamePicker}
                  className="min-h-[34px] px-2.5 rounded-xl bg-[#EFF6FF] border border-[#BAE6FD] text-[#0369A1] font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer hover:bg-[#DBEAFE]"
                >
                  <Users className="w-3.5 h-3.5" /> Gọi tên
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowTimer((v) => !v)}
                className={cn(
                  'min-h-[34px] px-2.5 rounded-xl border font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer',
                  showTimer
                    ? 'bg-[#1CB0F6] border-[#1492CE] text-white'
                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#1CB0F6]'
                )}
              >
                <Timer className="w-3.5 h-3.5" /> Bấm giờ
              </button>

              <button
                type="button"
                onClick={resetBoardOnly}
                className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#94A3B8] text-xs font-extrabold text-[#475569] inline-flex items-center gap-1 cursor-pointer"
                title="Trộn lại 12 ô mới (giữ nguyên điểm tổ hiện tại)"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Trộn ô
              </button>

              <button
                type="button"
                onClick={resetTeamScores}
                className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#FECDD3] text-xs font-extrabold text-[#64748B] hover:text-[#BE123C] cursor-pointer"
                title="Đặt lại điểm tất cả các tổ về 0"
              >
                0 điểm
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className={cn(
                  'min-h-[34px] px-3 rounded-xl border-2 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer',
                  isFullscreen
                    ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                    : 'bg-[#7C3AED] border-[#5B21B6] text-white hover:bg-[#6D28D9]'
                )}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" /> Thu nhỏ
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" /> Chiếu toàn màn hình
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Bộ chọn phạm vi dùng chung: 1 Unit / Nhiều Unit / Cả HK1 / Cả HK2 + Đề thi thử */}
          <TeacherScopeSelector
            currentUnit={unit}
            allUnits={unitsList}
            examPapers={examPapers}
            scope={scope}
            totalQuestions={totalPoolCount}
            onChange={handleChangeScope}
          />

          {showTimer && (
            <div className="rounded-xl overflow-hidden border border-[#BFDBFE]">
              <ClassroomTimerBar />
            </div>
          )}

          {/* Bảng điểm 2 hoặc 4 Tổ dùng chung toàn khu vực Giáo viên */}
          <TeamScoreboardBar
            variant="cards"
            step={5}
            activeTeam={safeActiveTeam}
            onSelectTeam={setActiveTeam}
          />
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
            <div className="flex flex-wrap justify-center gap-3">
              <KidButton variant="gold" size="lg" onClick={resetBoardOnly}>
                <RotateCcw className="w-5 h-5" /> Trộn 12 ô ván mới
              </KidButton>
            </div>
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
                    'rounded-3xl border-b-[6px] flex flex-col items-center justify-center gap-1 transition-all select-none',
                    isFullscreen ? 'aspect-[16/10]' : 'aspect-[4/3]',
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
          <div className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-hidden">
            <SurfaceCard className="w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-4 py-1 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-extrabold text-base text-[#B45309]">
                    Ô số #{activeTile.boxNum} • +{activeTile.points} điểm cho {TEAM_CONFIGS[safeActiveTeam].name}
                  </span>
                  {activeTile.unitLabel && resolvedUnits.length > 1 && (
                    <span className="px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#6D28D9] font-display font-extrabold text-xs">
                      {activeTile.unitLabel}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTile(null)}
                  title="Đóng tạm ô này (chưa tính mở)"
                  className="w-10 h-10 rounded-xl bg-[#F1F5F9] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {activeTile.kind !== 'question' ? (
                <div className="text-center space-y-4 py-6">
                  <div className="w-20 h-20 rounded-3xl bg-[#FEFCE8] border-2 border-[#FDE047] flex items-center justify-center mx-auto">
                    {activeTile.kind === 'extra_turn' ? (
                      <Sparkles className="w-11 h-11 text-[#EA580C]" />
                    ) : (
                      <Gift className="w-11 h-11 text-[#E0A800]" />
                    )}
                  </div>
                  <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
                    {activeTile.titleVi}
                  </h3>
                  <KidButton variant="gold" size="lg" onClick={() => finishBox(true)}>
                    {activeTile.kind === 'extra_turn'
                      ? `⭐ Nhận +${activeTile.points}đ & chọn tiếp 1 ô!`
                      : `🎉 Nhận ngay +${activeTile.points} điểm!`}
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
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getMediaUrl(activeTile.imageUrl)}
                          alt="Mystery prompt"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}

                    <div className={cn(activeTile.imageUrl ? 'sm:col-span-7' : 'sm:col-span-12', 'space-y-3')}>
                      {activeTile.questionText && (
                        <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]" lang="en-GB">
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
                          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#166534]" lang="en-GB">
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
                      <Check className="w-5 h-5" /> Đúng! +{activeTile.points}đ cho {TEAM_CONFIGS[safeActiveTeam].name}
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
    </TeacherFullscreenShell>
  );
}
