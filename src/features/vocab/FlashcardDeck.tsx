'use client';

import React, { useState } from 'react';
import { RotateCw, LayoutGrid, Layers, ChevronLeft, ChevronRight, CheckCircle2, RefreshCcw } from 'lucide-react';
import type { VocabItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { KidButton } from '@/components/ui/KidButton';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { cn } from '@/lib/cn';

interface FlashcardDeckProps {
  unitId: string;
  items: VocabItem[];
}

export function FlashcardDeck({ unitId, items }: FlashcardDeckProps) {
  const [mode, setMode] = useState<'deck' | 'grid'>('deck');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const { progress, markVocabStatus, recordUnitStation } = useProgressStore();
  const current = items[index];

  const masteredCount = items.filter(
    (v) => progress.vocabMastery[v.id]?.status === 'mastered'
  ).length;
  const pct = Math.round((masteredCount / Math.max(1, items.length)) * 100);

  const goTo = (nextIdx: number) => {
    const wrapped = (nextIdx + items.length) % items.length;
    setFlipped(false);
    setIndex(wrapped);
  };

  const handleMark = (status: 'learning' | 'mastered') => {
    if (!current) return;
    markVocabStatus(current.id, status);
    audioManager.playSfx(status === 'mastered' ? 'correct' : 'pop');
    if (status === 'mastered' && masteredCount + 1 >= items.length) {
      recordUnitStation(unitId, 'vocabDone');
      audioManager.playSfx('celebrate');
    }
    if (index < items.length - 1) {
      goTo(index + 1);
    } else {
      setFlipped(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[220px]">
          <ProgressBar
            value={pct}
            color="meadow"
            label={`Đã thuộc ${masteredCount}/${items.length} từ vựng`}
          />
        </div>
        <div className="inline-flex rounded-2xl bg-[#EFF6FF] p-1 border-2 border-[#DBEAFE]">
          <button
            type="button"
            onClick={() => setMode('deck')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors',
              mode === 'deck' ? 'bg-[#1CB0F6] text-white shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <Layers className="w-4 h-4" />
            Thẻ lật 3D
          </button>
          <button
            type="button"
            onClick={() => setMode('grid')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors',
              mode === 'grid' ? 'bg-[#1CB0F6] text-white shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <LayoutGrid className="w-4 h-4" />
            Danh sách
          </button>
        </div>
      </div>

      {mode === 'deck' && current ? (
        <div className="max-w-xl mx-auto space-y-5">
          {/* 3D Flip Card */}
          <div className="perspective-1000">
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
                'relative w-full min-h-[410px] sm:min-h-[430px] preserve-3d transition-transform duration-500 cursor-pointer select-none',
                flipped && 'rotate-y-180'
              )}
            >
              {/* Front Face */}
              <SurfaceCard
                padded={false}
                className="absolute inset-0 backface-hidden flex flex-col justify-between p-5 sm:p-6"
              >
                <div className="flex items-center justify-between text-sm font-bold text-[#64748B]">
                  <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                    Lesson {current.lesson} • Thẻ {index + 1}/{items.length}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1CB0F6]">
                    <RotateCw className="w-4 h-4" /> Chạm để lật
                  </span>
                </div>

                <div className="my-3 flex-1 flex items-center justify-center overflow-hidden rounded-2xl bg-[#F8FAFC] border border-[#E6ECF5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(current.imageUrl)}
                    alt={current.word}
                    className="max-h-[240px] w-auto object-contain rounded-xl"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                  <div className="text-center sm:text-left">
                    <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#1E293B]">
                      {current.word}
                    </p>
                    {current.ipa && (
                      <p className="text-base font-semibold text-[#64748B]">{current.ipa}</p>
                    )}
                  </div>
                  <AudioPlayButton audioUrl={current.audioUrl} fallbackText={current.word} />
                </div>
              </SurfaceCard>

              {/* Back Face */}
              <SurfaceCard
                padded={false}
                className="absolute inset-0 backface-hidden rotate-y-180 flex flex-col justify-between p-6 bg-gradient-to-b from-[#FFFDF7] to-[#EFF6FF]"
              >
                <div className="flex items-center justify-between text-sm font-bold text-[#64748B]">
                  <span className="px-3 py-1 rounded-full bg-[#FEFCE8] text-[#B45309]">
                    Nghĩa & Ví dụ SGK
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1CB0F6]">
                    <RotateCw className="w-4 h-4" /> Lật lại
                  </span>
                </div>

                <div className="space-y-4 text-center my-auto py-4">
                  <div>
                    <p className="font-display font-extrabold text-4xl text-[#1CB0F6]">
                      {current.word}
                    </p>
                    <p className="text-lg font-bold text-[#64748B] mt-1">
                      {current.partOfSpeech ? `(${current.partOfSpeech}) ` : ''}
                      {current.ipa}
                    </p>
                  </div>

                  <div className="inline-block px-5 py-2.5 rounded-2xl bg-white border-2 border-[#E6ECF5] shadow-xs">
                    <p className="font-display font-bold text-2xl text-[#1E293B]">
                      {current.meaningVi}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/90 border-2 border-[#DBEAFE] p-4 text-left space-y-2">
                    <p className="text-lg font-extrabold text-[#1E293B]">{current.exampleEn}</p>
                    <p className="text-base font-semibold text-[#64748B]">{current.exampleVi}</p>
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

                <p className="text-center text-sm font-bold text-[#64748B]">
                  Bấm nút bên dưới để đánh dấu mức độ nhớ nhé!
                </p>
              </SurfaceCard>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <KidButton
              variant="secondary"
              size="sm"
              onClick={() => goTo(index - 1)}
              aria-label="Thẻ trước"
            >
              <ChevronLeft className="w-5 h-5" /> Trước
            </KidButton>

            <div className="flex items-center gap-2.5 flex-1 justify-center">
              <KidButton variant="coral" size="sm" onClick={() => handleMark('learning')}>
                <RefreshCcw className="w-4 h-4" /> Cần ôn lại
              </KidButton>
              <KidButton variant="success" size="sm" onClick={() => handleMark('mastered')}>
                <CheckCircle2 className="w-5 h-5" /> Đã thuộc!
              </KidButton>
            </div>

            <KidButton
              variant="secondary"
              size="sm"
              onClick={() => goTo(index + 1)}
              aria-label="Thẻ tiếp theo"
            >
              Sau <ChevronRight className="w-5 h-5" />
            </KidButton>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {items.map((item) => {
            const isMastered = progress.vocabMastery[item.id]?.status === 'mastered';
            return (
              <SurfaceCard
                key={item.id}
                padded={false}
                className={cn(
                  'p-4 flex flex-col justify-between gap-3',
                  isMastered && 'border-[#58CC02] bg-[#F7FEE7]/50'
                )}
              >
                <div className="aspect-[3/2] rounded-2xl overflow-hidden bg-[#F8FAFC] border border-[#E6ECF5] flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(item.imageUrl)}
                    alt={item.word}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-display font-extrabold text-xl text-[#1E293B]">
                      {item.word}
                    </p>
                    {isMastered && <CheckCircle2 className="w-5 h-5 text-[#58CC02] shrink-0" />}
                  </div>
                  <p className="text-sm font-semibold text-[#64748B]">{item.ipa}</p>
                  <p className="text-base font-bold text-[#1CB0F6] mt-0.5">{item.meaningVi}</p>
                </div>
                <AudioPlayButton
                  audioUrl={item.audioUrl}
                  fallbackText={item.word}
                  size="sm"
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
