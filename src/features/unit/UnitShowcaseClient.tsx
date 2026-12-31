'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  AudioLines,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  LayoutGrid,
  MessageSquareText,
  PencilLine,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { FlashcardDeck } from '@/features/vocab/FlashcardDeck';
import { VocabDictationSprint } from '@/features/vocab/VocabDictationSprint';
import { SentenceBuilder } from '@/features/patterns/SentenceBuilder';
import { GuidedPatterns } from '@/features/patterns/GuidedPatterns';
import { ExerciseRunner } from '@/features/exercises/ExerciseRunner';
import { UnitCheatSheet } from '@/features/unit/UnitCheatSheet';
import { PhonicsLab } from '@/features/phonics/PhonicsLab';
import { UnitMiniGamesHub } from '@/features/games/UnitMiniGamesHub';
import { PraiseCardModal } from '@/features/gamification/PraiseCardModal';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { StarRating } from '@/components/ui/StarRating';
import { cn } from '@/lib/cn';

type TabId = 'vocab' | 'patterns' | 'practice' | 'phonics' | 'summary';
const VALID_TABS: readonly TabId[] = ['vocab', 'patterns', 'practice', 'phonics', 'summary'];

const TAB_LABELS_FOCUS: Record<TabId, string> = {
  vocab: 'Học Từ vựng',
  patterns: 'Học Mẫu câu',
  practice: 'Làm Bài tập',
  phonics: 'Luyện Trọng âm',
  summary: 'Tổng hợp',
};

function UnitShowcaseInner({ unit }: { unit: UnitData }) {
  const searchParams = useSearchParams();
  const qTab = searchParams.get('tab');
  const focusMode =
    FEATURE_FLAGS.student.focusModeSupport && searchParams.get('focus') === '1';

  const [tab, setTab] = useState<TabId>('vocab');
  const [vocabMode, setVocabMode] = useState<'flashcards' | 'dictation'>('flashcards');
  const [activeTier, setActiveTier] = useState<null | 'standard' | 'advance'>(null);
  const [showPraiseModal, setShowPraiseModal] = useState(false);
  const { progress, recordUnitStation } = useProgressStore();

  useEffect(() => {
    if (qTab && (VALID_TABS as readonly string[]).includes(qTab)) {
      if (qTab === 'phonics' && unit.guided) {
        setTab('patterns');
      } else if (qTab === 'summary' && !FEATURE_FLAGS.student.unitSummaryTab) {
        setTab('vocab');
      } else {
        setTab(qTab as TabId);
      }
    }
  }, [unit.id, unit.guided, qTab]);

  const uProg = progress.unitProgress[unit.id];
  const standardExercises = unit.exercises.filter((e) => e.tier === 'standard');
  const advanceExercises = unit.exercises.filter((e) => e.tier === 'advance');

  const masteredVocabCount = unit.vocab.filter(
    (v) => progress.vocabMastery[v.id]?.status === 'mastered'
  ).length;

  if (activeTier) {
    const list = activeTier === 'standard' ? standardExercises : advanceExercises;
    return (
      <ExerciseRunner
        unitId={unit.id}
        unitNumber={unit.number}
        unitTitleEn={unit.titleEn}
        tier={activeTier}
        exercises={list.length > 0 ? list : unit.exercises}
        onExit={() => setActiveTier(null)}
      />
    );
  }

  const tabs: Array<{
    id: TabId;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    done?: boolean;
  }> = [
    {
      id: 'vocab',
      label: `1. Học từ (${unit.vocab.length})`,
      shortLabel: 'Học từ',
      icon: <BookOpen className="w-5 h-5" />,
      done: uProg?.vocabDone,
    },
    {
      id: 'patterns',
      label: `2. Mẫu câu (${unit.patterns.length})`,
      shortLabel: 'Mẫu câu',
      icon: <MessageSquareText className="w-5 h-5" />,
      done: uProg?.patternsDone,
    },
    {
      id: 'practice',
      label: '3. Luyện tập',
      shortLabel: 'Luyện tập',
      icon: <PencilLine className="w-5 h-5" />,
      done: (uProg?.practiceBestScore ?? 0) >= 70,
    },
  ];

  if (!unit.guided && FEATURE_FLAGS.student.phonicsStation && unit.phonics.length > 0) {
    tabs.push({
      id: 'phonics',
      label: unit.phonics[0]?.type === 'intonation' ? '4. Ngữ điệu' : '4. Trọng âm',
      shortLabel: unit.phonics[0]?.type === 'intonation' ? 'Ngữ điệu' : 'Trọng âm',
      icon: <AudioLines className="w-5 h-5" />,
      done: uProg?.phonicsDone,
    });
  }

  if (FEATURE_FLAGS.student.unitSummaryTab) {
    tabs.push({
      id: 'summary',
      label: 'Tổng hợp',
      shortLabel: 'Tổng hợp',
      icon: <ClipboardList className="w-5 h-5" />,
    });
  }

  const handleSelectTab = (nextTab: TabId) => {
    audioManager.playSfx('pop');
    setTab(nextTab);
    if (nextTab === 'patterns' && !unit.guided) recordUnitStation(unit.id, 'patternsDone');
    if (nextTab === 'phonics') recordUnitStation(unit.id, 'phonicsDone');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const focusScoreText =
    tab === 'vocab'
      ? `Đã ôn ${masteredVocabCount}/${unit.vocab.length} từ vựng`
      : tab === 'practice' && (uProg?.practiceBestScore ?? 0) > 0
        ? `Đạt ${uProg?.practiceBestScore}% bài tập`
        : 'Hoàn thành bài cô giao!';

  const focusStars: 1 | 2 | 3 =
    (uProg?.starsEarned ?? 0) >= 3
      ? 3
      : tab === 'vocab' && masteredVocabCount >= unit.vocab.length
        ? 3
        : 2;

  return (
    <div className={cn('space-y-4 sm:space-y-5', !focusMode && 'pb-24 md:pb-6',
      unit.guided && '[&_button]:min-h-12 [&_a]:min-h-12 [&:has([data-speaking])_.after-lesson]:hidden')}>
      {/* Banner Chế độ Tập trung khi HS quét QR hoặc bấm Link Zalo cô giao */}
      {focusMode ? (
        <div className="rounded-2xl bg-gradient-to-r from-[#EFF6FF] to-[#ECFDDF] border-2 border-[#93C5FD] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-0.5 rounded-full bg-[#1CB0F6] text-white font-display font-extrabold text-xs shrink-0">
              📌 Bài cô giao
            </span>
            <p className="font-display font-bold text-sm sm:text-base text-[#1E293B] truncate">
              {TAB_LABELS_FOCUS[tab]} — Unit {unit.number}: {unit.titleEn}
            </p>
          </div>
          <Link
            href={`/${unit.grade}/unit/${unit.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-[#BFDBFE] hover:border-[#1CB0F6] font-display font-bold text-xs sm:text-sm text-[#1D4ED8] shrink-0"
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Xem cả Unit
          </Link>
        </div>
      ) : unit.guided && tab === 'patterns' ? null : (
        /* Dải tiến độ sao gọn gàng cho học sinh (0 nút Giáo viên!) */
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white border-2 border-[#E6ECF5] px-4 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <StarRating earned={uProg?.starsEarned ?? 0} size="sm" />
            <span className="font-display font-bold text-sm sm:text-base text-[#475569] truncate">
              {(uProg?.practiceBestScore ?? 0) > 0
                ? `Kỷ lục của con: ${uProg?.practiceBestScore}%`
                : unit.guided ? 'Làm bài nhận sao' : 'Học vui & làm bài nhận 3 sao vàng!'}
            </span>
          </div>
          {tab !== 'practice' && (
            <KidButton
              variant="success"
              size="sm"
              onClick={() => handleSelectTab('practice')}
              className="shrink-0 min-h-[38px] px-3.5 py-1.5 text-sm"
            >
              <PencilLine className="w-4 h-4" /> Làm bài
            </KidButton>
          )}
        </div>
      )}

      {/* Thanh chuyển chặng Desktop (ẩn khi đang ở Focus Mode) */}
      {!focusMode && (
        <div className="hidden md:flex flex-wrap gap-2.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTab(t.id)}
              className={cn(
                'min-h-[50px] px-5 py-2.5 rounded-2xl font-display font-bold text-lg inline-flex items-center gap-2 border-b-4 cursor-pointer transition-all',
                tab === t.id
                  ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                  : 'bg-white text-[#64748B] border-[#E6ECF5] border-2 hover:text-[#1E293B]'
              )}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.done && (
                <CheckCircle2
                  className={cn('w-4 h-4', tab === t.id ? 'text-white' : 'text-[#58CC02]')}
                />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Chặng 1: Học Từ vựng */}
      {tab === 'vocab' && (
        <div className="space-y-4">
          {FEATURE_FLAGS.student.vocabDictationMode && (
            <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5] max-w-md mx-auto">
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('pop');
                  setVocabMode('flashcards');
                }}
                className={cn(
                  'min-h-[42px] px-3 py-1.5 rounded-xl font-display font-extrabold text-sm cursor-pointer transition-all',
                  vocabMode === 'flashcards'
                    ? 'bg-[#1CB0F6] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                )}
              >
                🃏 Thẻ từ Flashcards
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('pop');
                  setVocabMode('dictation');
                }}
                className={cn(
                  'min-h-[42px] px-3 py-1.5 rounded-xl font-display font-extrabold text-sm cursor-pointer transition-all',
                  vocabMode === 'dictation'
                    ? 'bg-[#FF8A3D] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                )}
              >
                ⌨️ Nghe – Ghép chính tả
              </button>
            </div>
          )}

          {FEATURE_FLAGS.student.vocabDictationMode && vocabMode === 'dictation' ? (
            <VocabDictationSprint unitId={unit.id} items={unit.vocab} />
          ) : (
            <FlashcardDeck unitId={unit.id} items={unit.vocab} />
          )}

          {/* Dẫn dắt tuyến tính sang Bước 2 */}
          {!focusMode && (
            <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="font-display font-bold text-base text-[#9A3412] text-center sm:text-left">
                👏 Nhớ các từ vựng rồi? Mình chuyển sang {unit.guided ? 'học' : 'ghép'} <strong>Mẫu câu</strong> nhé!
              </p>
              <KidButton
                variant="coral"
                size="md"
                onClick={() => handleSelectTab('patterns')}
                className="w-full sm:w-auto shrink-0"
              >
                Qua Bước 2: Mẫu câu <ArrowRight className="w-4 h-4" />
              </KidButton>
            </div>
          )}
        </div>
      )}

      {/* Chặng 2: Học Mẫu câu */}
      {tab === 'patterns' && (
        <div className="space-y-4">
          {unit.guided ? (
            <GuidedPatterns unit={unit} guide={unit.guided} />
          ) : <SentenceBuilder patterns={unit.patterns} />}

          {/* Dẫn dắt tuyến tính sang Bước 3 */}
          {!focusMode && (
            <div className="after-lesson rounded-2xl bg-[#F0FDF4] border-2 border-[#BBF7D0] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="font-display font-bold text-base text-[#166534] text-center sm:text-left">
                ⭐ {unit.guided ? 'Sẵn sàng rồi chứ?' : 'Ghép câu siêu quá!'} Vào <strong>Luyện tập</strong> để gom đủ 3 sao vàng nào!
              </p>
              <KidButton
                variant="success"
                size="md"
                onClick={() => handleSelectTab('practice')}
                className="w-full sm:w-auto shrink-0"
              >
                Qua Bước 3: Luyện tập <ArrowRight className="w-4 h-4" />
              </KidButton>
            </div>
          )}
        </div>
      )}

      {/* Chặng 3: Luyện tập */}
      {tab === 'practice' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <SurfaceCard className="border-[#58CC02]/60 bg-gradient-to-b from-white to-[#F7FEE7] flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDDF] text-[#166534] font-display font-bold text-sm">
                  <Sparkles className="w-4 h-4" /> Bắt đầu từ đây
                </span>
                <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                  🎯 Luyện tập Cơ bản
                </h3>
                <p className="text-base font-semibold text-[#475569]">
                  <strong>{standardExercises.length} câu hỏi</strong> dễ → vừa: Nghe chọn tranh,
                  Nhìn tranh chọn từ, Nối cặp, Đánh vần &amp; Sắp xếp câu.
                </p>
                <p className="text-sm font-bold text-[#64748B]">⏱️ 4–5 phút • Đạt ≥70% nhận ⭐⭐</p>
              </div>
              <KidButton
                variant="success"
                size="lg"
                className="w-full"
                onClick={() => setActiveTier('standard')}
              >
                Bắt đầu ngay ({standardExercises.length} câu)
              </KidButton>
            </SurfaceCard>

            <SurfaceCard className="border-[#FF8A3D]/60 bg-gradient-to-b from-white to-[#FFF7ED] flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C] font-display font-bold text-sm">
                  <Trophy className="w-4 h-4" /> Chinh phục 3 Sao vàng
                </span>
                <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                  🚀 Thử thách Nâng cao
                </h3>
                <p className="text-base font-semibold text-[#475569]">
                  <strong>{advanceExercises.length} câu hỏi</strong> vận dụng mẫu câu tình huống,{' '}
                  {unit.guided ? 'đọc hiểu hội thoại' : 'trọng âm chuẩn SGK'} và sắp xếp câu dài.
                </p>
                <p className="text-sm font-bold text-[#64748B]">⏱️ 4–5 phút • Đạt ≥80% nhận ⭐⭐⭐</p>
              </div>
              <KidButton
                variant="coral"
                size="lg"
                className="w-full"
                disabled={advanceExercises.length === 0}
                onClick={() => setActiveTier('advance')}
              >
                Chinh phục Thử thách ({advanceExercises.length} câu)
              </KidButton>
            </SurfaceCard>
          </div>

          {FEATURE_FLAGS.student.unitMiniGamesInPractice && (
            <div className="space-y-3">
              <h3 className="font-display font-extrabold text-xl text-[#1E293B]">
                🎮 Mini-Games ôn từ vựng Unit {unit.number}
              </h3>
              <UnitMiniGamesHub items={unit.vocab} unitLabel={`Unit ${unit.number}: ${unit.titleEn}`} />
            </div>
          )}
        </div>
      )}

      {/* Chặng 4 (gọn cho E5): Trọng âm / Ngữ điệu */}
      {!unit.guided && tab === 'phonics' && FEATURE_FLAGS.student.phonicsStation && (
        <div className="space-y-4">
          <PhonicsLab unitId={unit.id} phonicsList={unit.phonics} />
          {!focusMode && (
            <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#BFDBFE] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="font-display font-bold text-base text-[#1D4ED8] text-center sm:text-left">
                🔊 Nghe kỹ trọng âm rồi? Quay lại <strong>Luyện tập</strong> thử sức nhé!
              </p>
              <KidButton
                variant="primary"
                size="md"
                onClick={() => handleSelectTab('practice')}
                className="w-full sm:w-auto shrink-0"
              >
                Làm Bài tập ngay <ArrowRight className="w-4 h-4" />
              </KidButton>
            </div>
          )}
        </div>
      )}

      {tab === 'summary' && FEATURE_FLAGS.student.unitSummaryTab && <UnitCheatSheet unit={unit} />}

      {/* Nút tạo Phiếu khen Zalo ngay trong Focus Mode để báo cáo Cô & Ba Mẹ */}
      {focusMode && (
        <SurfaceCard className="after-lesson p-4 sm:p-5 bg-gradient-to-r from-[#FEFCE8] via-white to-[#ECFDDF] border-[#FDE047] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-center sm:text-left">
            <p className="font-display font-extrabold text-lg text-[#1E293B]">
              🎉 Con đã hoàn thành bài ôn cô giao?
            </p>
            <p className="text-sm font-semibold text-[#64748B]">
              Bấm nhận <strong>Phiếu khen FunEnglish</strong> để Ba Mẹ gửi vào nhóm Zalo báo Cô nhé!
            </p>
          </div>
          <KidButton
            variant="gold"
            size="md"
            onClick={() => {
              audioManager.playSfx('celebrate');
              setShowPraiseModal(true);
            }}
            className="w-full sm:w-auto shrink-0"
          >
            <Award className="w-5 h-5" /> Tải Phiếu khen gửi Cô
          </KidButton>
        </SurfaceCard>
      )}

      {showPraiseModal && (
        <PraiseCardModal
          activityTitle={`Unit ${unit.number}: ${unit.titleEn}`}
          modeLabel={`Bài ôn cô giao • ${TAB_LABELS_FOCUS[tab]}`}
          scoreText={focusScoreText}
          stars={focusStars}
          badgeLabel="🌟 Chăm chỉ hoàn thành bài cô giao"
          onClose={() => setShowPraiseModal(false)}
        />
      )}

      {/* Mobile Fixed Bottom Tab Bar (ẩn khi Focus Mode để trẻ tập trung 100%) */}
      {!focusMode && (
        <nav
          aria-label="Chuyển chặng học trong Unit"
          className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t-2 border-[#E6ECF5] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
        >
          <div
            className={cn(
              'grid px-2 py-1.5 gap-1',
              tabs.length === 3 ? 'grid-cols-3' : tabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
            )}
          >
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTab(t.id)}
                  className={cn(
                    'relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-2xl transition-all cursor-pointer select-none min-h-[54px]',
                    active
                      ? 'bg-[#EFF6FF] text-[#1CB0F6]'
                      : 'text-[#64748B] hover:text-[#1E293B]'
                  )}
                >
                  <div className="relative">
                    {t.icon}
                    {t.done && (
                      <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#58CC02] ring-2 ring-white" />
                    )}
                  </div>
                  <span className="font-display font-bold text-xs leading-tight truncate max-w-full">
                    {t.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

export function UnitShowcaseClient({ unit }: { unit: UnitData }) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center font-display font-bold text-[#64748B]">
          Đang tải bài học Unit {unit.number}...
        </div>
      }
    >
      <UnitShowcaseInner unit={unit} />
    </Suspense>
  );
}
