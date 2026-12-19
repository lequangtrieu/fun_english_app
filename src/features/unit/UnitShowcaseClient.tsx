'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  MessageSquareText,
  AudioLines,
  Image as ImageIcon,
  PencilLine,
  Sparkles,
  Trophy,
  CheckCircle2,
} from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { FlashcardDeck } from '@/features/vocab/FlashcardDeck';
import { SentenceBuilder } from '@/features/patterns/SentenceBuilder';
import { ExerciseRunner } from '@/features/exercises/ExerciseRunner';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { StarRating } from '@/components/ui/StarRating';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { cn } from '@/lib/cn';

type TabId = 'vocab' | 'patterns' | 'practice' | 'phonics' | 'poster';

export function UnitShowcaseClient({ unit }: { unit: UnitData }) {
  const [tab, setTab] = useState<TabId>('vocab');
  const [activeTier, setActiveTier] = useState<null | 'standard' | 'advance'>(null);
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

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; done?: boolean }> = [
    {
      id: 'vocab',
      label: `1. Từ vựng (${unit.vocab.length})`,
      icon: <BookOpen className="w-5 h-5" />,
      done: uProg?.vocabDone,
    },
    {
      id: 'patterns',
      label: `2. Mẫu câu (${unit.patterns.length})`,
      icon: <MessageSquareText className="w-5 h-5" />,
      done: uProg?.patternsDone,
    },
    {
      id: 'practice',
      label: `3. Bài tập (${unit.exercises.length})`,
      icon: <PencilLine className="w-5 h-5" />,
      done: (uProg?.practiceBestScore ?? 0) >= 70,
    },
    {
      id: 'phonics',
      label: 'Trọng âm (L3)',
      icon: <AudioLines className="w-5 h-5" />,
      done: uProg?.phonicsDone,
    },
    ...(unit.posterUrl
      ? [{ id: 'poster' as const, label: 'Poster Unit', icon: <ImageIcon className="w-5 h-5" /> }]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Unit Star Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border-2 border-[#E6ECF5] px-4 py-3">
        <div className="flex items-center gap-3">
          <StarRating earned={uProg?.starsEarned ?? 0} size="md" />
          <span className="font-display font-bold text-base text-[#475569]">
            {(uProg?.practiceBestScore ?? 0) > 0
              ? `Kỷ lục bài tập: ${uProg?.practiceBestScore}%`
              : 'Học từ vựng, mẫu câu và làm bài tập để nhận đủ 3 sao nhé!'}
          </span>
        </div>
        <KidButton
          variant="success"
          size="sm"
          onClick={() => {
            setTab('practice');
          }}
        >
          <PencilLine className="w-4 h-4" /> Làm bài tập ngay
        </KidButton>
      </div>

      {/* Station Tabs */}
      <div className="flex flex-wrap gap-2.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              setTab(t.id);
              if (t.id === 'patterns') recordUnitStation(unit.id, 'patternsDone');
              if (t.id === 'phonics') recordUnitStation(unit.id, 'phonicsDone');
            }}
            className={cn(
              'min-h-[50px] px-4 sm:px-5 py-2.5 rounded-2xl font-display font-bold text-base sm:text-lg inline-flex items-center gap-2 border-b-4 cursor-pointer transition-all',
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

      {tab === 'vocab' && <FlashcardDeck unitId={unit.id} items={unit.vocab} />}

      {tab === 'patterns' && <SentenceBuilder patterns={unit.patterns} />}

      {tab === 'practice' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Standard Mode */}
          <SurfaceCard className="border-[#58CC02]/60 bg-gradient-to-b from-white to-[#F7FEE7] flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDDF] text-[#166534] font-display font-bold text-sm">
                <Sparkles className="w-4 h-4" /> Khuyên dùng đầu tiên
              </span>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
                🎯 Luyện tập Cơ bản
              </h3>
              <p className="text-base font-semibold text-[#475569]">
                Gồm <strong>{standardExercises.length} câu hỏi</strong> vui nhộn theo bậc thang dễ →
                khó: Nghe chọn tranh, Nhìn tranh chọn từ, Nối cặp, Đánh vần chữ cái, Điền từ và Sắp
                xếp câu.
              </p>
              <p className="text-sm font-bold text-[#64748B]">⏱️ Khoảng 4–5 phút • Đạt ≥70% nhận ⭐⭐</p>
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

          {/* Advance Mode */}
          <SurfaceCard className="border-[#FF8A3D]/60 bg-gradient-to-b from-white to-[#FFF7ED] flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C] font-display font-bold text-sm">
                <Trophy className="w-4 h-4" /> Chinh phục 3 Sao vàng
              </span>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
                🚀 Thử thách Nâng cao
              </h3>
              <p className="text-base font-semibold text-[#475569]">
                Gồm <strong>{advanceExercises.length} câu hỏi</strong> vận dụng ngữ pháp tình huống,
                trọng âm chuẩn SGK, điền từ không gợi ý và sắp xếp câu dài.
              </p>
              <p className="text-sm font-bold text-[#64748B]">⏱️ Khoảng 4–5 phút • Đạt ≥80% nhận ⭐⭐⭐</p>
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
      )}

      {tab === 'phonics' && (
        <div className="space-y-4">
          {unit.phonics.map((ph) => (
            <SurfaceCard key={ph.id} className="space-y-4">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-[#FEFCE8] text-[#B45309] font-bold text-sm mb-2">
                  Lesson 3 • Trọng âm chuẩn SGK
                </span>
                <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">{ph.titleVi}</h3>
                <p className="text-base font-semibold text-[#64748B] mt-1">{ph.ruleVi}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ph.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-display font-extrabold text-xl text-[#1CB0F6]">
                        {item.highlight}
                      </p>
                      <p className="text-base font-semibold text-[#475569]">{item.text}</p>
                    </div>
                    <AudioPlayButton
                      audioUrl={item.audioUrl}
                      fallbackText={item.text}
                      size="sm"
                      showSlow={false}
                      label="Nghe"
                    />
                  </div>
                ))}
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}

      {tab === 'poster' && unit.posterUrl && (
        <SurfaceCard className="space-y-3">
          <h3 className="font-display font-extrabold text-xl text-[#1E293B]">
            Poster Tổng hợp Kiến thức Unit {unit.number}
          </h3>
          <div className="rounded-2xl overflow-hidden border-2 border-[#E6ECF5] bg-[#F8FAFC]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(unit.posterUrl)}
              alt={`Poster ${unit.titleEn}`}
              className="w-full h-auto object-contain"
            />
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
