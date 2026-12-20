'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  MessageSquareText,
  AudioLines,
  ClipboardList,
  PencilLine,
  Sparkles,
  Trophy,
  CheckCircle2,
  Presentation,
} from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { FlashcardDeck } from '@/features/vocab/FlashcardDeck';
import { VocabDictationSprint } from '@/features/vocab/VocabDictationSprint';
import { SentenceBuilder } from '@/features/patterns/SentenceBuilder';
import { ExerciseRunner } from '@/features/exercises/ExerciseRunner';
import { UnitCheatSheet } from '@/features/unit/UnitCheatSheet';
import { PhonicsLab } from '@/features/phonics/PhonicsLab';
import { ClassroomModeStage } from '@/features/classroom/ClassroomModeStage';
import { UnitMiniGamesHub } from '@/features/games/UnitMiniGamesHub';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { StarRating } from '@/components/ui/StarRating';
import { cn } from '@/lib/cn';

type TabId = 'vocab' | 'patterns' | 'practice' | 'phonics' | 'summary';

export function UnitShowcaseClient({ unit }: { unit: UnitData }) {
  const [tab, setTab] = useState<TabId>('vocab');
  const [vocabMode, setVocabMode] = useState<'flashcards' | 'dictation'>('flashcards');
  const [activeTier, setActiveTier] = useState<null | 'standard' | 'advance'>(null);
  const [classroomOpen, setClassroomOpen] = useState(false);
  const { progress, recordUnitStation } = useProgressStore();

  const uProg = progress.unitProgress[unit.id];
  const standardExercises = unit.exercises.filter((e) => e.tier === 'standard');
  const advanceExercises = unit.exercises.filter((e) => e.tier === 'advance');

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
      label: `1. Từ vựng (${unit.vocab.length})`,
      shortLabel: 'Từ vựng',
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
      label: `3. Bài tập (${unit.exercises.length})`,
      shortLabel: 'Bài tập',
      icon: <PencilLine className="w-5 h-5" />,
      done: (uProg?.practiceBestScore ?? 0) >= 70,
    },
    {
      id: 'phonics',
      label:
        unit.phonics[0]?.type === 'intonation'
          ? 'Ngữ điệu (L3)'
          : unit.phonics[0]?.type === 'sentence_stress'
            ? 'Trọng âm câu (L3)'
            : 'Trọng âm (L3)',
      shortLabel: unit.phonics[0]?.type === 'intonation' ? 'Ngữ điệu' : 'Trọng âm',
      icon: <AudioLines className="w-5 h-5" />,
      done: uProg?.phonicsDone,
    },
    {
      id: 'summary',
      label: 'Tổng hợp',
      shortLabel: 'Tổng hợp',
      icon: <ClipboardList className="w-5 h-5" />,
    },
  ];

  const handleSelectTab = (nextTab: TabId) => {
    audioManager.playSfx('pop');
    setTab(nextTab);
    if (nextTab === 'patterns') recordUnitStation(unit.id, 'patternsDone');
    if (nextTab === 'phonics') recordUnitStation(unit.id, 'phonicsDone');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-24 md:pb-6">
      {/* Compact Star Status Strip + Classroom Mode Trigger */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-white border-2 border-[#E6ECF5] px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <StarRating earned={uProg?.starsEarned ?? 0} size="sm" />
          <span className="font-display font-bold text-sm sm:text-base text-[#475569] truncate">
            {(uProg?.practiceBestScore ?? 0) > 0
              ? `Kỷ lục: ${uProg?.practiceBestScore}%`
              : 'Học & làm bài nhận 3 sao!'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              setClassroomOpen(true);
            }}
            title="Phóng to toàn màn hình giảng dạy trên Tivi / Máy chiếu (ẩn điểm cá nhân)"
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F5F3FF] hover:bg-[#EDE9FE] border-2 border-[#DDD6FE] text-[#6D28D9] font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Presentation className="w-4 h-4 shrink-0" />
            <span>Chiếu lớp</span>
          </button>
          {tab !== 'practice' && (
            <KidButton
              variant="success"
              size="sm"
              onClick={() => handleSelectTab('practice')}
              className="shrink-0 min-h-[38px] px-3 py-1.5 text-sm"
            >
              <PencilLine className="w-4 h-4" /> Làm bài
            </KidButton>
          )}
        </div>
      </div>

      {/* Desktop Top Tabs (Hidden on Mobile — Mobile uses Fixed Bottom Tab Bar) */}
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

      {/* Active Tab Content */}
      {tab === 'vocab' && (
        <div className="space-y-4">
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

          {vocabMode === 'flashcards' ? (
            <FlashcardDeck unitId={unit.id} items={unit.vocab} />
          ) : (
            <VocabDictationSprint unitId={unit.id} items={unit.vocab} />
          )}
        </div>
      )}

      {tab === 'patterns' && <SentenceBuilder patterns={unit.patterns} />}

      {tab === 'practice' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <SurfaceCard className="border-[#58CC02]/60 bg-gradient-to-b from-white to-[#F7FEE7] flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDDF] text-[#166534] font-display font-bold text-sm">
                  <Sparkles className="w-4 h-4" /> Khuyên dùng đầu tiên
                </span>
                <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                  🎯 Luyện tập Cơ bản
                </h3>
                <p className="text-base font-semibold text-[#475569]">
                  <strong>{standardExercises.length} câu hỏi</strong> dễ → khó: Nghe chọn tranh, Nhìn
                  tranh chọn từ, Nối cặp, Đánh vần, Điền từ & Sắp xếp câu.
                </p>
                <p className="text-sm font-bold text-[#64748B]">⏱️ 4–5 phút • Đạt ≥70% nhận ⭐⭐</p>
              </div>
              <KidButton
                variant="success"
                size="lg"
                className="w-full"
                onClick={() => setActiveTier('standard')}
              >
                Bắt đầu Cơ bản ({standardExercises.length} câu)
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
                  <strong>{advanceExercises.length} câu hỏi</strong> vận dụng ngữ pháp tình huống,
                  trọng âm chuẩn SGK, tự gõ từ và sắp xếp câu dài.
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

          {/* Phase 3: 2 Unit Mini-Games */}
          <div className="space-y-3">
            <h3 className="font-display font-extrabold text-xl text-[#1E293B]">
              🎮 Mini-Games ôn từ vựng Unit {unit.number}
            </h3>
            <UnitMiniGamesHub items={unit.vocab} unitLabel={`Unit ${unit.number}: ${unit.titleEn}`} />
          </div>
        </div>
      )}

      {tab === 'phonics' && <PhonicsLab unitId={unit.id} phonicsList={unit.phonics} />}

      {tab === 'summary' && <UnitCheatSheet unit={unit} />}

      {classroomOpen && (
        <ClassroomModeStage
          unit={unit}
          initialMode={
            tab === 'patterns' ? 'patterns' : tab === 'phonics' ? 'phonics' : 'vocab'
          }
          onClose={() => setClassroomOpen(false)}
        />
      )}

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Friendly Native App Experience) */}
      <nav
        aria-label="Chuyển trạm học trong Unit"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t-2 border-[#E6ECF5] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 px-1.5 py-1.5 gap-1">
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
                <span className="font-display font-bold text-[11px] leading-tight truncate max-w-full">
                  {t.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
