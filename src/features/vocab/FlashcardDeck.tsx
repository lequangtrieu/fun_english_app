'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCw,
  LayoutGrid,
  Layers,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Eye,
  EyeOff,
  RefreshCcw,
} from 'lucide-react';
import type { GradeId, VocabItem } from '@/types/schema';
import { getGradeProfile } from '@/config/gradeProfiles';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { KidButton } from '@/components/ui/KidButton';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { cn } from '@/lib/cn';

interface FlashcardDeckProps {
  grade: GradeId;
  unitId: string;
  items: VocabItem[];
  initialLesson?: 1 | 2;
}

export function FlashcardDeck({ grade, unitId, items, initialLesson }: FlashcardDeckProps) {
  const profile = getGradeProfile(grade);
  const [mode, setMode] = useState<'deck' | 'grid'>('deck');
  const [lessonFilter, setLessonFilter] = useState<'all' | 1 | 2>(
    profile.student.hasLessonFilter ? (initialLesson ?? 'all') : 'all'
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hideWord, setHideWord] = useState(false);
  const autoRead = true;

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const { progress, markVocabStatus, recordUnitStation } = useProgressStore();

  useEffect(() => {
    setLessonFilter(profile.student.hasLessonFilter ? (initialLesson ?? 'all') : 'all');
    setIndex(0);
    setFlipped(false);
  }, [unitId, initialLesson, profile.student.hasLessonFilter]);

  const l1Count = items.filter((v) => v.lesson === 1).length;
  const l2Count = items.filter((v) => v.lesson === 2).length;
  const hasMultipleLessons = profile.student.hasLessonFilter && l1Count > 0 && l2Count > 0;

  const activeItems = useMemo(() => {
    if (lessonFilter === 'all') return items;
    const filtered = items.filter((v) => v.lesson === lessonFilter);
    return filtered.length > 0 ? filtered : items;
  }, [items, lessonFilter]);
  const safeIndex = Math.min(index, Math.max(0, activeItems.length - 1));
  const current = activeItems[safeIndex];

  // Preload current & next card studio audio for instant playback on 4G
  useEffect(() => {
    if (!current) return;
    audioManager.preload(current.audioUrl);
    audioManager.preload(current.exampleAudioUrl);
    const nextItem = activeItems[(safeIndex + 1) % activeItems.length];
    if (nextItem) {
      audioManager.preload(nextItem.audioUrl);
    }
  }, [current, safeIndex, activeItems]);

  const masteredCount = activeItems.filter(
    (v) => progress.vocabMastery[v.id]?.status === 'mastered'
  ).length;
  const totalMasteredAll = items.filter(
    (v) => progress.vocabMastery[v.id]?.status === 'mastered'
  ).length;
  const pct = Math.round((masteredCount / Math.max(1, activeItems.length)) * 100);

  const handleSelectLesson = (next: 'all' | 1 | 2) => {
    audioManager.stop();
    audioManager.playSfx('pop');
    setLessonFilter(next);
    setIndex(0);
    setFlipped(false);
  };

  const goTo = (nextIdx: number) => {
    const wrapped = (nextIdx + activeItems.length) % activeItems.length;
    setFlipped(false);
    setIndex(wrapped);
    if (autoRead && activeItems[wrapped]) {
      const target = activeItems[wrapped];
      void audioManager.playClip(target.audioUrl, { fallbackText: target.word });
    }
  };

  const handleMark = (status: 'learning' | 'mastered') => {
    if (!current) return;
    const wasMastered = progress.vocabMastery[current.id]?.status === 'mastered';
    markVocabStatus(current.id, status);
    audioManager.playSfx(status === 'mastered' ? 'correct' : 'pop');
    const nextMasteredAll = totalMasteredAll + (status === 'mastered' && !wasMastered ? 1 : 0);
    const nextMasteredActive = masteredCount + (status === 'mastered' && !wasMastered ? 1 : 0);
    if (status === 'mastered' && nextMasteredAll >= items.length) {
      recordUnitStation(grade, unitId, 'vocabDone');
      audioManager.playSfx('celebrate');
    } else if (status === 'mastered' && nextMasteredActive >= activeItems.length) {
      audioManager.playSfx('celebrate');
    }
    if (safeIndex < activeItems.length - 1) {
      goTo(safeIndex + 1);
    } else {
      setFlipped(false);
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    // Horizontal swipe threshold (> 55px and clearly horizontal)
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      audioManager.playSfx('pop');
      if (dx < 0) goTo(safeIndex + 1);
      else goTo(safeIndex - 1);
    }
  };

  return (
    <div className="space-y-4">
      {/* Lọc nhanh theo Lesson (tách mềm: mặc định xem cả Unit, chạm 1 cái để học đúng Lesson) */}
      {hasMultipleLessons && (
        <div
          className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#EFF6FF] p-1.5 border border-[#BFDBFE]"
          role="group"
          aria-label="Lọc từ vựng theo Lesson"
        >
          {(
            [
              { id: 'all' as const, label: `Tất cả (${items.length})` },
              { id: 1 as const, label: `Lesson 1 (${l1Count})` },
              { id: 2 as const, label: `Lesson 2 (${l2Count})` },
            ]
          ).map((opt) => (
            <button
              key={String(opt.id)}
              type="button"
              aria-pressed={lessonFilter === opt.id}
              onClick={() => handleSelectLesson(opt.id)}
              className={cn(
                'min-h-[44px] px-2.5 py-1.5 rounded-xl font-display font-bold text-sm sm:text-base cursor-pointer transition-all',
                lessonFilter === opt.id
                  ? 'bg-[#1CB0F6] text-white border-b-4 border-[#1492CE]'
                  : 'text-[#1E3A8A] hover:bg-white'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Top Progress + Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex-1 min-w-[180px]">
          <ProgressBar
            value={pct}
            color="meadow"
            label={`Đã thuộc ${masteredCount}/${activeItems.length} từ`}
          />
        </div>

        <div className="flex items-center gap-2">
          {mode === 'deck' && (
            <button
              type="button"
              aria-pressed={hideWord}
              onClick={() => {
                audioManager.playSfx('pop');
                setHideWord((v) => !v);
                setFlipped(false);
              }}
              className={cn(
                'min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-2 font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors',
                hideWord
                  ? 'bg-[#FFF7ED] border-[#FF8A3D] text-[#C2410C]'
                  : 'bg-white border-[#E6ECF5] text-[#64748B] hover:border-[#FF8A3D]'
              )}
              title="Che chữ tiếng Anh ở mặt trước để nhìn tranh tự đoán từ"
            >
              {hideWord ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{hideWord ? 'Đang che chữ' : 'Tự đố'}</span>
            </button>
          )}

          <div className="inline-flex rounded-2xl bg-[#EFF6FF] p-1 border-2 border-[#DBEAFE]">
            <button
              type="button"
              onClick={() => setMode('deck')}
              className={cn(
                'inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors',
                mode === 'deck' ? 'bg-[#1CB0F6] text-white shadow-xs' : 'text-[#64748B]'
              )}
            >
              <Layers className="w-4 h-4" />
              <span className="hidden sm:inline">Thẻ lật</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('grid')}
              className={cn(
                'inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors',
                mode === 'grid' ? 'bg-[#1CB0F6] text-white shadow-xs' : 'text-[#64748B]'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Danh sách</span>
            </button>
          </div>
        </div>
      </div>

      {masteredCount >= activeItems.length && activeItems.length > 0 && (
        <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] px-4 py-2.5 flex items-center justify-between gap-2">
          <p className="font-display font-extrabold text-sm sm:text-base text-[#166534]">
            🎉 Giỏi quá! Con đã thuộc trọn bộ {activeItems.length} từ
            {lessonFilter === 'all' ? ' của Unit này' : ` Lesson ${lessonFilter}`}!
          </p>
          <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
        </div>
      )}

      {mode === 'deck' && current ? (
        <div className="max-w-xl mx-auto space-y-4">
          {/* 3D Flip Card with Swipe Support */}
          <div className="perspective-1000" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                audioManager.playSfx('pop');
                setFlipped((f) => !f);
              }}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              aria-label="Chạm để lật thẻ từ vựng"
              className={cn(
                'relative w-full min-h-[390px] sm:min-h-[430px] preserve-3d transition-transform duration-500 cursor-pointer select-none',
                flipped && 'rotate-y-180'
              )}
            >
              {/* Front Face */}
              <SurfaceCard
                padded={false}
                className="absolute inset-0 backface-hidden flex flex-col justify-between p-4 sm:p-6"
              >
                <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#64748B]">
                  <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                    Lesson {current.lesson} • {safeIndex + 1}/{activeItems.length}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1CB0F6]">
                    <RotateCw className="w-3.5 h-3.5" /> Chạm lật • Vuốt đổi thẻ
                  </span>
                </div>

                <div className="my-2.5 flex-1 flex items-center justify-center overflow-hidden rounded-2xl bg-[#F8FAFC] border border-[#E6ECF5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(current.imageUrl)}
                    alt={current.word}
                    className="max-h-[210px] sm:max-h-[240px] w-auto object-contain rounded-xl"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-1">
                  <div className="text-center sm:text-left">
                    {hideWord ? (
                      <p className="font-display font-bold text-lg text-[#FF8A3D]">
                        🤔 Con có nhớ từ này không? Lật thẻ nhé!
                      </p>
                    ) : (
                      <>
                        <p className="font-display font-extrabold text-2xl sm:text-4xl text-[#1E293B] leading-tight">
                          {current.word}
                        </p>
                        {current.ipa && (
                          <p className="text-sm sm:text-base font-semibold text-[#64748B]">
                            {current.ipa}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <AudioPlayButton
                    audioUrl={current.audioUrl}
                    fallbackText={current.word}
                    size="sm"
                    showSlow={true}
                  />
                </div>
              </SurfaceCard>

              {/* Back Face */}
              <SurfaceCard
                padded={false}
                className="absolute inset-0 backface-hidden rotate-y-180 flex flex-col justify-between p-4 sm:p-6 bg-gradient-to-b from-[#FFFDF7] to-[#EFF6FF]"
              >
                <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#64748B]">
                  <span className="px-2.5 py-1 rounded-full bg-[#FEFCE8] text-[#B45309]">
                    Nghĩa & Ví dụ SGK
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1CB0F6]">
                    <RotateCw className="w-3.5 h-3.5" /> Lật lại
                  </span>
                </div>

                <div className="space-y-3 text-center my-auto py-2">
                  <div>
                    <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#1CB0F6] leading-tight">
                      {current.word}
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#64748B] mt-0.5">
                      {current.partOfSpeech ? `(${current.partOfSpeech}) ` : ''}
                      {current.ipa}
                    </p>
                  </div>

                  <div className="inline-block px-4 py-2 rounded-2xl bg-white border-2 border-[#E6ECF5] shadow-xs">
                    <p className="font-display font-bold text-xl sm:text-2xl text-[#1E293B]">
                      {current.meaningVi}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/90 border-2 border-[#DBEAFE] p-3.5 text-left space-y-1.5">
                    <p className="text-base sm:text-lg font-extrabold text-[#1E293B]">
                      {current.exampleEn}
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-[#64748B]">
                      {current.exampleVi}
                    </p>
                    {current.exampleAudioUrl && (
                      <div className="pt-1">
                        <AudioPlayButton
                          audioUrl={current.exampleAudioUrl}
                          fallbackText={current.exampleEn}
                          label="Nghe câu mẫu"
                          size="sm"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </SurfaceCard>
            </div>
          </div>

          {/* Thumb-Friendly 50/50 Primary Action Row */}
          <div className="grid grid-cols-2 gap-3">
            <KidButton
              variant="coral"
              size="md"
              className="w-full"
              onClick={() => handleMark('learning')}
            >
              <RefreshCcw className="w-5 h-5" /> Cần ôn lại
            </KidButton>
            <KidButton
              variant="success"
              size="md"
              className="w-full"
              onClick={() => handleMark('mastered')}
            >
              <CheckCircle2 className="w-5 h-5" /> Đã thuộc!
            </KidButton>
          </div>

          {/* Compact Prev / Dot Indicator / Next Row */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <KidButton
              variant="secondary"
              size="sm"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Thẻ trước"
            >
              <ChevronLeft className="w-5 h-5" /> Trước
            </KidButton>

            <div className="flex items-center gap-1.5">
              {activeItems.map((it, i) => {
                const isMastered = progress.vocabMastery[it.id]?.status === 'mastered';
                return (
                  <button
                    key={it.id}
                    type="button"
                    aria-label={`Thẻ ${i + 1}`}
                    onClick={() => goTo(i)}
                    className={cn(
                      'h-2.5 rounded-full transition-all cursor-pointer',
                      i === safeIndex
                        ? 'w-6 bg-[#1CB0F6]'
                        : isMastered
                          ? 'w-2.5 bg-[#58CC02]'
                          : 'w-2.5 bg-[#CBD5E1]'
                    )}
                  />
                );
              })}
            </div>

            <KidButton
              variant="secondary"
              size="sm"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Thẻ tiếp theo"
            >
              Sau <ChevronRight className="w-5 h-5" />
            </KidButton>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {activeItems.map((item) => {
            const isMastered = progress.vocabMastery[item.id]?.status === 'mastered';
            return (
              <SurfaceCard
                key={item.id}
                padded={false}
                className={cn(
                  'p-3 sm:p-4 flex flex-col justify-between gap-2.5',
                  isMastered && 'border-[#58CC02] bg-[#F7FEE7]/50'
                )}
              >
                <div className="aspect-[3/2] rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E6ECF5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(item.imageUrl)}
                    alt={item.word}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-display font-extrabold text-base sm:text-xl text-[#1E293B] leading-tight">
                      {item.word}
                    </p>
                    {isMastered && <CheckCircle2 className="w-4 h-4 text-[#58CC02] shrink-0" />}
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#64748B] truncate">
                    {item.ipa}
                  </p>
                  <p className="text-sm sm:text-base font-bold text-[#1CB0F6] mt-0.5 leading-snug">
                    {item.meaningVi}
                  </p>
                </div>
                <AudioPlayButton
                  audioUrl={item.audioUrl}
                  fallbackText={item.word}
                  size="sm"
                  showSlow={false}
                  label="Nghe"
                />
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
