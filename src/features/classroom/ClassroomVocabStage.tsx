'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Languages,
  Shuffle,
  Volume2,
} from 'lucide-react';
import type { UnitData, VocabItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { PhonicsLetterBar } from '@/features/vocab/PhonicsLetterBar';
import { cn } from '@/lib/cn';

type LessonFilter = 'all' | 1 | 2;

interface ClassroomVocabStageProps {
  unit: UnitData;
  lessonFilter: LessonFilter;
  onChangeLessonFilter: (next: LessonFilter) => void;
  hasAuxStrip: boolean;
  isActive: boolean;
  keyboardDisabled: boolean;
}

export function ClassroomVocabStage({
  unit,
  lessonFilter,
  onChangeLessonFilter,
  hasAuxStrip,
  isActive,
  keyboardDisabled,
}: ClassroomVocabStageProps) {
  const getFilteredVocab = useCallback(
    (filter: LessonFilter): VocabItem[] => {
      if (filter === 'all') return [...unit.vocab];
      const subset = unit.vocab.filter((v) => v.lesson === filter);
      return subset.length > 0 ? subset : [...unit.vocab];
    },
    [unit.vocab]
  );

  const [deck, setDeck] = useState<VocabItem[]>(() => getFilteredVocab(lessonFilter));
  const [cardIdx, setCardIdx] = useState(0);
  const [showWord, setShowWord] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [showExample, setShowExample] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);

  useEffect(() => {
    setDeck(getFilteredVocab(lessonFilter));
    setCardIdx(0);
    setIsShuffled(false);
  }, [lessonFilter, getFilteredVocab]);

  const currentCard = deck[cardIdx] ?? deck[0];

  useEffect(() => {
    if (!isActive || !currentCard) return;
    audioManager.preload(currentCard.audioUrl);
    audioManager.preload(currentCard.exampleAudioUrl);
    const next = deck[(cardIdx + 1) % deck.length];
    if (next) audioManager.preload(next.audioUrl);
  }, [isActive, currentCard, cardIdx, deck]);

  const handlePrevCard = useCallback(() => {
    audioManager.playSfx('pop');
    setCardIdx((i) => (i - 1 + deck.length) % deck.length);
  }, [deck.length]);

  const handleNextCard = useCallback(() => {
    audioManager.playSfx('pop');
    setCardIdx((i) => (i + 1) % deck.length);
  }, [deck.length]);

  const handleToggleShuffle = () => {
    audioManager.playSfx('pop');
    const base = getFilteredVocab(lessonFilter);
    if (isShuffled) {
      setDeck(base);
      setCardIdx(0);
      setIsShuffled(false);
    } else {
      const copy = [...base];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      setDeck(copy);
      setCardIdx(0);
      setIsShuffled(true);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';
      if (isTyping || keyboardDisabled) return;

      const lower = e.key.toLowerCase();
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCard();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevCard();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setShowWord((v) => !v);
      } else if (lower === 'a' && currentCard) {
        e.preventDefault();
        void audioManager.playClip(currentCard.audioUrl, { fallbackText: currentCard.word });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardDisabled, handleNextCard, handlePrevCard, currentCard]);

  if (!currentCard) return null;

  return (
    <div className="max-w-6xl w-full mx-auto my-auto space-y-3">
      <PhonicsLetterBar phonics={unit.phonics} compact />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {unit.vocab.some((v) => v.lesson === 1) && unit.vocab.some((v) => v.lesson === 2) && (
            <div className="inline-flex rounded-xl bg-white p-0.5 border-2 border-[#E6ECF5]">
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
                  onClick={() => {
                    audioManager.playSfx('pop');
                    onChangeLessonFilter(opt.id);
                  }}
                  className={cn(
                    'min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors',
                    lessonFilter === opt.id
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-[#64748B] hover:text-[#1E293B]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowWord((v) => !v)}
            className={cn(
              'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              showWord
                ? 'bg-white border-[#1CB0F6] text-[#0369A1]'
                : 'bg-[#1CB0F6] border-[#1492CE] text-white'
            )}
          >
            {showWord ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {showWord ? 'Hiện chữ Anh' : 'Đang ẩn chữ (Đố lớp)'}
          </button>

          <button
            type="button"
            onClick={() => setShowVi((v) => !v)}
            className={cn(
              'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              showVi
                ? 'bg-white border-[#58CC02] text-[#15803D]'
                : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B]'
            )}
          >
            <Languages className="w-4 h-4" /> {showVi ? 'Hiện nghĩa' : 'Ẩn nghĩa'}
          </button>

          <button
            type="button"
            onClick={() => setShowExample((v) => !v)}
            className={cn(
              'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              showExample
                ? 'bg-[#FFF7ED] border-[#FF8A3D] text-[#C2410C]'
                : 'bg-white border-[#E6ECF5] text-[#475569]'
            )}
          >
            💬 {showExample ? 'Hiện ví dụ' : 'Ẩn ví dụ'}
          </button>

          <button
            type="button"
            onClick={handleToggleShuffle}
            className={cn(
              'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              isShuffled
                ? 'bg-[#F5F3FF] border-[#8B5CF6] text-[#6D28D9]'
                : 'bg-white border-[#E6ECF5] text-[#475569]'
            )}
          >
            <Shuffle className="w-4 h-4" /> {isShuffled ? 'Đã trộn' : 'Trộn thẻ'}
          </button>
        </div>

        <span className="font-display font-extrabold text-sm sm:text-base text-[#64748B]">
          Thẻ {cardIdx + 1} / {deck.length} • Lesson {currentCard.lesson}
        </span>
      </div>

      <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
        <div
          onClick={() =>
            void audioManager.playClip(currentCard.audioUrl, { fallbackText: currentCard.word })
          }
          title="Chạm vào tranh để phát âm chuẩn SGK"
          className={cn(
            'lg:col-span-6 w-full rounded-3xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3 flex items-center justify-center cursor-pointer hover:border-[#1CB0F6] transition-all',
            hasAuxStrip ? 'h-[36vh] sm:h-[40vh]' : 'h-[40vh] sm:h-[48vh]'
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getMediaUrl(currentCard.imageUrl)}
            alt={currentCard.word}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-3">
          {showWord ? (
            <>
              <h2
                className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-[#1E293B] leading-tight break-words"
                lang="en-GB"
              >
                {currentCard.word}
              </h2>
              {currentCard.ipa && (
                <p className="font-body font-bold text-xl sm:text-2xl text-[#1CB0F6]">
                  {currentCard.ipa}
                </p>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowWord(true)}
              className="w-full py-6 px-5 rounded-3xl border-4 border-dashed border-[#BAE6FD] bg-[#F0F9FF] hover:bg-[#E0F2FE] text-center cursor-pointer transition-all"
            >
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#0284C7]">
                ❓ Đố cả lớp: Đây là từ gì?
              </p>
              <p className="text-sm sm:text-base font-bold text-[#64748B] mt-1">
                Bấm vào đây hoặc nhấn Space để hiện chữ!
              </p>
            </button>
          )}

          {showVi && (
            <div className="px-4 py-1.5 rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC]">
              <p className="font-display font-extrabold text-xl sm:text-2xl text-[#166534]">
                {currentCard.meaningVi}
              </p>
            </div>
          )}

          {showExample && (
            <div className="w-full rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]" lang="en-GB">
                  &ldquo;{currentCard.exampleEn}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void audioManager.playClip(currentCard.exampleAudioUrl ?? '', {
                      fallbackText: currentCard.exampleEn,
                    })
                  }
                  className="w-10 h-10 rounded-xl bg-[#FF8A3D] text-white flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Nghe câu ví dụ"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
              {showVi && (
                <p className="text-sm sm:text-base font-bold text-[#64748B]">
                  {currentCard.exampleVi}
                </p>
              )}
            </div>
          )}

          <AudioPlayButton
            audioUrl={currentCard.audioUrl}
            fallbackText={currentCard.word}
            size="md"
            showSlow={true}
            label="Nghe giọng SGK"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handlePrevCard}
          className="min-h-[48px] px-5 rounded-2xl bg-white border-2 border-b-4 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-extrabold text-base sm:text-lg text-[#1E293B] inline-flex items-center gap-2 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" /> Thẻ trước
        </button>
        <p className="hidden md:block text-xs font-bold text-[#94A3B8]">
          Phím tắt: ← / → chuyển thẻ • Space ẩn/hiện chữ • A nghe audio • R gọi tên • T bấm giờ
        </p>
        <button
          type="button"
          onClick={handleNextCard}
          className="min-h-[48px] px-5 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1492CE] hover:bg-[#29B9FF] font-display font-extrabold text-base sm:text-lg text-white inline-flex items-center gap-2 cursor-pointer"
        >
          Thẻ tiếp <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
