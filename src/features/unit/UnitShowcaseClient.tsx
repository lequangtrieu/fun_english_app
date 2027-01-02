'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  LayoutGrid,
  MessageSquareText,
  PencilLine,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { getGradeProfile } from '@/config/gradeProfiles';
import { audioManager } from '@/lib/audio/AudioManager';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { getUnitProgress } from '@/lib/storage/progressKeys';
import { FlashcardDeck } from '@/features/vocab/FlashcardDeck';
import { PhonicsLetterBar } from '@/features/vocab/PhonicsLetterBar';
import { GuidedPatterns } from '@/features/patterns/GuidedPatterns';
import { LessonDialogue } from '@/features/patterns/LessonDialogue';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { ExerciseRunner } from '@/features/exercises/ExerciseRunner';
import { PraiseCardModal } from '@/features/gamification/PraiseCardModal';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { StarRating } from '@/components/ui/StarRating';
import { cn } from '@/lib/cn';

type TabId = 'vocab' | 'patterns' | 'practice';
const VALID_TABS: readonly TabId[] = ['vocab', 'patterns', 'practice'];

const TAB_LABELS_FOCUS: Record<TabId, string> = {
  vocab: 'Học Từ vựng',
  patterns: 'Học Mẫu câu',
  practice: 'Làm Bài tập',
};

function UnitShowcaseInner({ unit }: { unit: UnitData }) {
  const profile = getGradeProfile(unit.grade);
  const searchParams = useSearchParams();
  const qTab = searchParams.get('tab');
  const qLesson = searchParams.get('lesson');
  const initialLesson: 1 | 2 | undefined =
    profile.student.hasLessonFilter ? (qLesson === '1' ? 1 : qLesson === '2' ? 2 : undefined) : undefined;
  const focusMode =
    FEATURE_FLAGS.student.focusModeSupport && searchParams.get('focus') === '1';

  const [tab, setTab] = useState<TabId>('vocab');
  const [activeTier, setActiveTier] = useState<null | 'standard' | 'advance'>(null);
  const [showPraiseModal, setShowPraiseModal] = useState(false);
  const { progress, recordUnitStation } = useProgressStore();

  useEffect(() => {
    if (qTab === 'summary') {
      setTab('vocab');
    } else if (qTab === 'phonics') {
      // Bảo toàn liên kết QR cũ ?tab=phonics -> mở chặng Mẫu câu
      setTab('patterns');
    } else if (qTab && (VALID_TABS as readonly string[]).includes(qTab)) {
      setTab(qTab as TabId);
    }
  }, [unit.id, qTab]);

  const uProg = getUnitProgress(progress, unit.grade, unit.id);
  const standardExercises = unit.exercises.filter((e) => e.tier === 'standard');
  const advanceExercises = unit.exercises.filter((e) => e.tier === 'advance');
  const supportsAdvanceTier =
    profile.student.practiceTiers.includes('advance') && advanceExercises.length > 0;

  const focusVocabItems = initialLesson
    ? unit.vocab.filter((v) => v.lesson === initialLesson)
    : unit.vocab;
  const masteredVocabCount = focusVocabItems.filter(
    (v) => progress.vocabMastery[v.id]?.status === 'mastered'
  ).length;

  if (activeTier) {
    const list =
      activeTier === 'standard'
        ? supportsAdvanceTier
          ? standardExercises
          : unit.exercises
        : advanceExercises;
    return (
      <ExerciseRunner
        grade={unit.grade}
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
      label: `1. ${profile.student.stageLabels.vocab} (${unit.vocab.length})`,
      shortLabel: profile.student.stageLabels.vocab,
      icon: <BookOpen className="w-5 h-5" />,
      done: uProg?.vocabDone,
    },
    {
      id: 'patterns',
      label: `2. ${profile.student.stageLabels.patterns} (${unit.patterns.length})`,
      shortLabel: profile.student.stageLabels.patterns,
      icon: <MessageSquareText className="w-5 h-5" />,
      done: uProg?.patternsDone,
    },
    {
      id: 'practice',
      label: `3. ${profile.student.stageLabels.practice}`,
      shortLabel: profile.student.stageLabels.practice,
      icon: <PencilLine className="w-5 h-5" />,
      done: (uProg?.practiceBestScore ?? 0) >= 70,
    },
  ];

  const handleSelectTab = (nextTab: TabId) => {
    audioManager.playSfx('pop');
    setTab(nextTab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const focusLessonSuffix =
    initialLesson && (tab === 'vocab' || tab === 'patterns')
      ? ` (Lesson ${initialLesson})`
      : '';

  const focusScoreText =
    tab === 'vocab'
      ? `Đã ôn ${masteredVocabCount}/${focusVocabItems.length} từ vựng${focusLessonSuffix}`
      : tab === 'practice' && (uProg?.practiceBestScore ?? 0) > 0
        ? `Đạt ${uProg?.practiceBestScore}% bài tập`
        : `Hoàn thành bài cô giao${focusLessonSuffix}!`;

  const focusStars: 1 | 2 | 3 =
    (uProg?.starsEarned ?? 0) >= 3
      ? 3
      : tab === 'vocab' && masteredVocabCount >= focusVocabItems.length
        ? 3
        : 2;

  return (
    <div
      className={cn(
        'space-y-4 sm:space-y-5 [&_button]:min-h-12 [&_a]:min-h-12 [&:has([data-speaking])_.after-lesson]:hidden',
        !focusMode && 'pb-24 md:pb-6'
      )}
    >
      {/* Banner Chế độ Tập trung khi HS quét QR hoặc bấm Link Zalo cô giao */}
      {focusMode ? (
        <div className="rounded-2xl bg-gradient-to-r from-[#EFF6FF] to-[#ECFDDF] border-2 border-[#93C5FD] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-0.5 rounded-full bg-[#1CB0F6] text-white font-display font-extrabold text-xs shrink-0">
              📌 Bài cô giao
            </span>
            <p className="font-display font-bold text-sm sm:text-base text-[#1E293B] truncate">
              {TAB_LABELS_FOCUS[tab]}{focusLessonSuffix} — Unit {unit.number}: {unit.titleEn}
            </p>
          </div>
          <Link
            href={`/${unit.grade}/unit/${unit.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-[#BFDBFE] hover:border-[#1CB0F6] font-display font-bold text-xs sm:text-sm text-[#1D4ED8] shrink-0"
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Xem cả Unit
          </Link>
        </div>
      ) : tab === 'patterns' ? null : (
        /* Dải tiến độ sao gọn gàng cho học sinh (0 nút Giáo viên!) */
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white border-2 border-[#E6ECF5] px-4 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <StarRating earned={uProg?.starsEarned ?? 0} size="sm" />
            <span className="font-display font-bold text-sm sm:text-base text-[#475569] truncate">
              {(uProg?.practiceBestScore ?? 0) > 0
                ? `Kỷ lục của con: ${uProg?.practiceBestScore}%`
                : 'Làm bài nhận sao'}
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
          <PhonicsLetterBar
            phonics={unit.phonics}
            onPlayStart={() => recordUnitStation(unit.grade, unit.id, 'vocabDone')}
          />
          <FlashcardDeck
            grade={unit.grade}
            unitId={unit.id}
            items={unit.vocab}
            initialLesson={initialLesson}
          />

          {/* Dẫn dắt tuyến tính sang Bước 2 */}
          {!focusMode && (
            <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="font-display font-bold text-base text-[#9A3412] text-center sm:text-left">
                👏 Nhớ các từ vựng rồi? Mình chuyển sang học <strong>{profile.student.stageLabels.patterns}</strong> nhé!
              </p>
              <KidButton
                variant="coral"
                size="md"
                onClick={() => handleSelectTab('patterns')}
                className="w-full sm:w-auto shrink-0"
              >
                Qua Bước 2: {profile.student.stageLabels.patterns} <ArrowRight className="w-4 h-4" />
              </KidButton>
            </div>
          )}
        </div>
      )}

      {/* Chặng 2: Học Mẫu câu (có fallback sạch khi Unit chưa có khối guided) */}
      {tab === 'patterns' && (
        <div className="space-y-4">
          {unit.guided ? (
            <GuidedPatterns unit={unit} guide={unit.guided} initialLesson={initialLesson} />
          ) : (
            <div className="space-y-4">
              {unit.patterns.map((p) => {
                const options = p.slots[0]?.options ?? [];
                return (
                  <SurfaceCard key={p.id} className="p-4 sm:p-6 space-y-4">
                    <div className="space-y-1">
                      <span className="inline-block px-3 py-0.5 rounded-full bg-[#FFF7ED] text-[#C2410C] font-display font-extrabold text-xs">
                        Lesson {p.lesson}
                      </span>
                      <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
                        {p.titleVi}
                      </h2>
                    </div>

                    <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#BFDBFE] p-4 space-y-1.5">
                      <p className="font-display font-extrabold text-lg sm:text-xl text-[#0369A1]" lang="en-GB">
                        {p.questionTemplate}
                      </p>
                      <p className="font-display font-extrabold text-lg sm:text-xl text-[#166534]" lang="en-GB">
                        {p.answerTemplate}
                      </p>
                      <p className="text-sm font-semibold text-[#475569] pt-1">💡 {p.grammarTipVi}</p>
                    </div>

                    {options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {options.map((opt) => (
                          <div
                            key={opt.id}
                            className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {opt.imageUrl && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={getMediaUrl(opt.imageUrl)}
                                  alt={opt.en}
                                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-contain bg-white border border-[#E2E8F0] p-1 shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]" lang="en-GB">
                                  {opt.answerEn ?? opt.en}
                                </p>
                                <p className="text-sm font-semibold text-[#64748B]">{opt.vi}</p>
                              </div>
                            </div>
                            <AudioPlayButton
                              audioUrl={opt.audioUrl ?? ''}
                              fallbackText={opt.answerEn ?? opt.en}
                              size="sm"
                              showSlow={false}
                              onPlayStart={() => recordUnitStation(unit.grade, unit.id, 'patternsDone')}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <LessonDialogue pattern={p} />
                  </SurfaceCard>
                );
              })}
            </div>
          )}

          {/* Dẫn dắt tuyến tính sang Bước 3 */}
          {!focusMode && (
            <div className="after-lesson rounded-2xl bg-[#F0FDF4] border-2 border-[#BBF7D0] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="font-display font-bold text-base text-[#166534] text-center sm:text-left">
                ⭐ Sẵn sàng rồi chứ? Vào <strong>{profile.student.stageLabels.practice}</strong> để gom đủ 3 sao vàng nào!
              </p>
              <KidButton
                variant="success"
                size="md"
                onClick={() => handleSelectTab('practice')}
                className="w-full sm:w-auto shrink-0"
              >
                Qua Bước 3: {profile.student.stageLabels.practice} <ArrowRight className="w-4 h-4" />
              </KidButton>
            </div>
          )}
        </div>
      )}

      {/* Chặng 3: Luyện tập */}
      {tab === 'practice' && (
        <div className="space-y-6">
          <div className={cn('grid grid-cols-1 gap-4 sm:gap-5', supportsAdvanceTier && 'md:grid-cols-2')}>
            <SurfaceCard className="border-[#58CC02]/60 bg-gradient-to-b from-white to-[#F7FEE7] flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDDF] text-[#166534] font-display font-bold text-sm">
                  <Sparkles className="w-4 h-4" /> Bắt đầu từ đây
                </span>
                <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                  {supportsAdvanceTier ? '🎯 Luyện tập Cơ bản' : '🎯 Chơi bài tập vui'}
                </h3>
                <p className="text-base font-semibold text-[#475569]">
                  {supportsAdvanceTier ? (
                    <>
                      <strong>{standardExercises.length} câu hỏi</strong> dễ → vừa: Nghe chọn tranh,
                      Nhìn tranh chọn từ, Nối cặp, Đánh vần &amp; Sắp xếp câu.
                    </>
                  ) : (
                    <>
                      <strong>{unit.exercises.length} câu hỏi</strong> trực quan Nghe &amp; Chạm tranh —
                      không cần gõ bàn phím!
                    </>
                  )}
                </p>
                <p className="text-sm font-bold text-[#64748B]">
                  {supportsAdvanceTier
                    ? '⏱️ 4–5 phút • Đạt ≥70% nhận ⭐⭐'
                    : '⏱️ 2–3 phút • Đạt ≥90% nhận ⭐⭐⭐'}
                </p>
              </div>
              <KidButton
                variant="success"
                size="lg"
                className="w-full"
                onClick={() => setActiveTier('standard')}
              >
                Bắt đầu ngay ({supportsAdvanceTier ? standardExercises.length : unit.exercises.length} câu)
              </KidButton>
            </SurfaceCard>

            {supportsAdvanceTier && (
              <SurfaceCard className="border-[#FF8A3D]/60 bg-gradient-to-b from-white to-[#FFF7ED] flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C] font-display font-bold text-sm">
                    <Trophy className="w-4 h-4" /> Chinh phục 3 Sao vàng
                  </span>
                  <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                    🚀 Thử thách Nâng cao
                  </h3>
                  <p className="text-base font-semibold text-[#475569]">
                    <strong>{advanceExercises.length} câu hỏi</strong> vận dụng mẫu câu tình huống,
                    đọc hiểu hội thoại và sắp xếp câu dài.
                  </p>
                  <p className="text-sm font-bold text-[#64748B]">⏱️ 4–5 phút • Đạt ≥80% nhận ⭐⭐⭐</p>
                </div>
                <KidButton
                  variant="coral"
                  size="lg"
                  className="w-full"
                  onClick={() => setActiveTier('advance')}
                >
                  Chinh phục Thử thách ({advanceExercises.length} câu)
                </KidButton>
              </SurfaceCard>
            )}
          </div>
        </div>
      )}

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
          grade={unit.grade}
          activityTitle={`Unit ${unit.number}: ${unit.titleEn}`}
          modeLabel={`Bài ôn cô giao • ${TAB_LABELS_FOCUS[tab]}${focusLessonSuffix}`}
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
          <div className="grid grid-cols-3 px-2 py-1.5 gap-1">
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
