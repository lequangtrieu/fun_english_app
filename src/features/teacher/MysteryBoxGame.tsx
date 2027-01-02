'use client';

import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Eye,
  Gift,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ClassroomTimerBar } from '@/features/classroom/ClassroomTimerBar';
import { useTeacherSession } from './useTeacherSession';
import { lockPageScroll } from '@/lib/ui/scrollLock';
import { cn } from '@/lib/cn';

type LessonScope = 'all' | 1 | 2;

interface MysteryTile {
  boxNum: number;
  kind: 'question' | 'bonus' | 'extra_turn';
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

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function build12Boxes(unit: UnitData, lessonScope: LessonScope, seed: number): MysteryTile[] {
  const rng = mulberry32(seed * 9973 + unit.number * 313 + (lessonScope === 'all' ? 7 : lessonScope * 41));
  const candidates: Array<Omit<MysteryTile, 'boxNum'>> = [];

  const filteredVocab =
    lessonScope === 'all'
      ? unit.vocab
      : unit.vocab.filter((v) => v.lesson === lessonScope);
  const vocabList = filteredVocab.length > 0 ? filteredVocab : unit.vocab;

  const filteredPatterns =
    lessonScope === 'all'
      ? unit.patterns
      : unit.patterns.filter((p) => p.lesson === lessonScope);
  const patternList = filteredPatterns.length > 0 ? filteredPatterns : unit.patterns;

  // 1. Kho câu hỏi Từ vựng (nhìn tranh nói từ)
  for (const v of vocabList) {
    candidates.push({
      kind: 'question',
      points: 15,
      titleVi: '🖼️ Nhìn tranh nói từ tiếng Anh',
      imageUrl: v.imageUrl,
      audioUrl: v.audioUrl,
      answerText: v.word,
      extraVi: `${v.ipa} • ${v.meaningVi}`,
    });
  }

  // 2. Kho câu hỏi Mẫu câu SGK
  for (const p of patternList) {
    for (const opt of p.slots[0]?.options ?? []) {
      candidates.push({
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

  // 3. Bổ sung câu hỏi từ kho Bài tập của Unit (khi chơi Cả Unit hoặc cần thêm đa dạng cho ván mới)
  if (lessonScope === 'all') {
    for (const ex of unit.exercises) {
      if (ex.kind === 'multiple_choice') {
        const correct = ex.options.find((o) => o.id === ex.answerId);
        if (correct) {
          candidates.push({
            kind: 'question',
            points: 20,
            titleVi: '⚡ Trắc nghiệm nhanh',
            imageUrl: ex.imageUrl,
            questionText: ex.questionText,
            answerText: correct.text,
            extraVi: ex.explanationVi,
          });
        }
      } else if (ex.kind === 'fill_in_blank') {
        candidates.push({
          kind: 'question',
          points: 20,
          titleVi: '✍️ Điền từ còn thiếu',
          imageUrl: ex.imageUrl,
          questionText: ex.sentenceWithBlank,
          answerText: ex.acceptedAnswers[0],
          extraVi: ex.explanationVi,
        });
      } else if (ex.kind === 'reorder_words') {
        candidates.push({
          kind: 'question',
          points: 25,
          titleVi: '🧩 Sắp xếp thành câu đúng',
          questionText: ex.chunks.join('  /  '),
          answerText: ex.acceptedSentences[0],
          extraVi: ex.explanationVi,
        });
      }
    }
  }

  // Xáo trộn toàn bộ kho ứng viên rồi chọn 10 câu đa dạng cho mỗi ván mới
  const pool = seededShuffle(candidates, rng).slice(0, 10);

  // Nếu 1 lesson vẫn chưa đủ 10 câu hỏi, bổ sung thêm thẻ nghe-đọc từ vựng trong cùng lesson
  let extraIdx = 0;
  while (pool.length < 10 && vocabList.length > 0) {
    const v = vocabList[extraIdx % vocabList.length];
    pool.push({
      kind: 'question',
      points: 15,
      titleVi: '🔊 Nghe giọng SGK & đọc to nghĩa tiếng Việt',
      audioUrl: v.audioUrl,
      questionText: v.word,
      answerText: `${v.word} — ${v.meaningVi}`,
      extraVi: v.exampleEn,
    });
    extraIdx += 1;
  }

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
  onOpenNamePicker,
}: {
  unit: UnitData;
  onOpenNamePicker?: () => void;
}) {
  const { session, setTeamCount, adjustTeamScore, resetTeamScores } = useTeacherSession();
  const [lessonScope, setLessonScope] = useState<LessonScope>('all');
  const [activeTeam, setActiveTeam] = useState(0);
  const [seed, setSeed] = useState(1);
  const [openedBoxes, setOpenedBoxes] = useState<number[]>([]);
  const [activeTile, setActiveTile] = useState<MysteryTile | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTimer, setShowTimer] = useState(false);

  const safeActiveTeam = activeTeam % session.teamCount;

  const tiles = useMemo(
    () => build12Boxes(unit, lessonScope, seed),
    [unit, lessonScope, seed]
  );

  useEffect(() => {
    if (!isFullscreen && !activeTile) return;
    const unlock = lockPageScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeTile) {
          setActiveTile(null);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, activeTile]);

  const handleChangeLesson = (next: LessonScope) => {
    audioManager.playSfx('pop');
    setLessonScope(next);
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

  const content = (
    <div className={cn('space-y-3.5', isFullscreen && 'max-w-6xl w-full mx-auto my-auto')}>
      {/* Header & Scoreboard */}
      <SurfaceCard className="p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
              🎁 12 Ô số Bí mật • U{unit.number}
            </span>

            {/* Bộ lọc Lesson 1 / Lesson 2 / Cả Unit */}
            <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-xl border border-[#E2E8F0]">
              {(
                [
                  { id: 'all' as const, label: 'Cả Unit' },
                  { id: 1 as const, label: 'L1' },
                  { id: 2 as const, label: 'L2' },
                ]
              ).map((opt) => (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => handleChangeLesson(opt.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer',
                    lessonScope === opt.id ? 'bg-[#7C3AED] text-white' : 'text-[#64748B]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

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

        {showTimer && (
          <div className="rounded-xl overflow-hidden border border-[#BFDBFE]">
            <ClassroomTimerBar />
          </div>
        )}

        {/* Bảng điểm 2 hoặc 4 Tổ (đồng bộ cùng Chiếu bảng Pro, có nút +5 / -5 nhanh) */}
        <div className={cn('grid gap-2.5', session.teamCount === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4')}>
          {TEAMS.slice(0, session.teamCount).map((t, idx) => {
            const isTurn = idx === safeActiveTeam;
            return (
              <div
                key={t.name}
                onClick={() => setActiveTeam(idx)}
                className={cn(
                  'rounded-2xl border-2 p-2.5 text-center transition-all cursor-pointer',
                  isTurn ? `${t.style} ring-4 ring-[#FFC800]/60 scale-[1.01]` : 'bg-white border-[#E6ECF5] opacity-85'
                )}
              >
                <p className="font-display font-extrabold text-xs sm:text-sm">
                  {t.emoji} {t.name} {isTurn && '👈 Chọn ô'}
                </p>
                <div className="flex items-center justify-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      audioManager.playSfx('pop');
                      adjustTeamScore(idx, -5);
                    }}
                    className="w-7 h-7 rounded-lg bg-white/90 border border-[#CBD5E1] hover:border-[#EF4444] text-[#475569] flex items-center justify-center cursor-pointer"
                    aria-label={`Trừ 5 điểm của ${t.name}`}
                    title="-5 điểm"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] min-w-[44px] tabular-nums">
                    {session.teamScores[idx]}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      audioManager.playSfx('correct');
                      adjustTeamScore(idx, 5);
                    }}
                    className="w-7 h-7 rounded-lg bg-white/90 border border-[#CBD5E1] hover:border-[#58CC02] text-[#15803D] flex items-center justify-center cursor-pointer"
                    aria-label={`Cộng 5 điểm cho ${t.name}`}
                    title="+5 điểm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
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
              <span className="px-4 py-1 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-extrabold text-base text-[#B45309]">
                Ô số #{activeTile.boxNum} • +{activeTile.points} điểm cho {TEAMS[safeActiveTeam].name}
              </span>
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
                    <Check className="w-5 h-5" /> Đúng! +{activeTile.points}đ cho {TEAMS[safeActiveTeam].name}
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

  if (isFullscreen) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="12 Ô số Bí mật toàn màn hình"
        className="fixed inset-0 z-50 bg-[#FFFDF7] overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 flex flex-col"
      >
        {content}
      </div>
    );
  }

  return content;
}
