'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Languages,
  Volume2,
  X,
} from 'lucide-react';
import type { ExerciseItem, UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { cn } from '@/lib/cn';

type TierFilter = 'all' | 'standard' | 'advance';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function getExerciseAudioUrl(ex: ExerciseItem): string | undefined {
  if ('audioUrl' in ex && ex.audioUrl) return ex.audioUrl;
  return undefined;
}

export function ClassroomExerciseCard({
  item,
  revealed,
  audioLabel = 'Phát audio (A)',
}: {
  item: ExerciseItem;
  revealed: boolean;
  audioLabel?: string;
}) {
  const audioUrl = getExerciseAudioUrl(item);
  const current = item;

  return (
    <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-5 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#F1F5F9] pb-3">
        <div className="space-y-0.5 min-w-0 flex-1">
          <p className="font-display font-extrabold text-lg sm:text-2xl text-[#0369A1]" lang="en-GB">
            {current.promptEn}
          </p>
          <p className="text-sm sm:text-base font-bold text-[#64748B]">{current.promptVi}</p>
        </div>
        {audioUrl && (
          <AudioPlayButton
            audioUrl={audioUrl}
            size="md"
            showSlow={true}
            label={audioLabel}
          />
        )}
      </div>

      {/* Render nội dung theo từng dạng bài (đủ 8 dạng: Unit & Đề thi thử TT27) */}
      {current.kind === 'multiple_choice' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-4">
            {current.imageUrl && (
              <div className="w-48 sm:w-56 aspect-[4/3] rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-2 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMediaUrl(current.imageUrl)}
                  alt="Question visual"
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="flex-1 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-4 sm:p-5 w-full">
              <p
                className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] whitespace-pre-line leading-snug"
                lang="en-GB"
              >
                {current.questionText}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((opt, i) => {
              const isCorrect = opt.id === current.answerId;
              return (
                <div
                  key={opt.id}
                  className={cn(
                    'rounded-2xl border-2 px-4 py-3.5 flex items-center gap-3 transition-all',
                    revealed && isCorrect
                      ? 'bg-[#ECFDDF] border-[#58CC02] ring-2 ring-[#58CC02]/30'
                      : 'bg-white border-[#E2E8F0]'
                  )}
                >
                  <span
                    className={cn(
                      'w-10 h-10 rounded-xl font-display font-extrabold text-lg flex items-center justify-center shrink-0',
                      revealed && isCorrect
                        ? 'bg-[#58CC02] text-white'
                        : 'bg-[#F1F5F9] text-[#475569]'
                    )}
                  >
                    {LETTERS[i] ?? opt.id.toUpperCase()}
                  </span>
                  <span
                    className={cn(
                      'font-display font-extrabold text-xl sm:text-2xl',
                      revealed && isCorrect ? 'text-[#166534]' : 'text-[#1E293B]'
                    )}
                    lang="en-GB"
                  >
                    {opt.text}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {current.kind === 'listen_choose_picture' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {current.options.map((opt, i) => {
            const isCorrect = opt.id === current.answerId;
            return (
              <div
                key={opt.id}
                className={cn(
                  'rounded-2xl border-4 p-2.5 flex flex-col items-center gap-2 transition-all',
                  revealed && isCorrect
                    ? 'bg-[#ECFDDF] border-[#58CC02] scale-[1.02]'
                    : 'bg-[#F8FAFC] border-[#E6ECF5]'
                )}
              >
                <div className="relative w-full aspect-[4/3] rounded-xl bg-white overflow-hidden p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(opt.imageUrl)}
                    alt={opt.label}
                    className="w-full h-full object-contain"
                  />
                  <span
                    className={cn(
                      'absolute top-1.5 left-1.5 w-9 h-9 rounded-xl font-display font-extrabold text-lg flex items-center justify-center shadow-xs',
                      revealed && isCorrect
                        ? 'bg-[#58CC02] text-white'
                        : 'bg-white border-2 border-[#CBD5E1] text-[#334155]'
                    )}
                  >
                    {LETTERS[i]}
                  </span>
                </div>
                {revealed && (
                  <span
                    className={cn(
                      'font-display font-extrabold text-base sm:text-lg text-center',
                      isCorrect ? 'text-[#166534]' : 'text-[#64748B]'
                    )}
                    lang="en-GB"
                  >
                    {opt.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {current.kind === 'listen_tick_cross' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-6 aspect-[4/3] max-h-[38vh] w-full rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(current.imageUrl)}
              alt={current.pictureLabel}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="md:col-span-6 grid grid-cols-2 gap-3.5">
            <div
              className={cn(
                'min-h-[84px] rounded-2xl border-4 font-display font-extrabold text-2xl flex items-center justify-center gap-2 transition-all',
                revealed && current.expectedTick
                  ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534] scale-[1.03]'
                  : 'bg-white border-[#E2E8F0] text-[#64748B]'
              )}
            >
              <Check className="w-7 h-7" /> Đúng (✓)
            </div>
            <div
              className={cn(
                'min-h-[84px] rounded-2xl border-4 font-display font-extrabold text-2xl flex items-center justify-center gap-2 transition-all',
                revealed && !current.expectedTick
                  ? 'bg-[#FFF1F2] border-[#FF5C6C] text-[#BE123C] scale-[1.03]'
                  : 'bg-white border-[#E2E8F0] text-[#64748B]'
              )}
            >
              <X className="w-7 h-7" /> Sai (✗)
            </div>
          </div>
        </div>
      )}

      {current.kind === 'listen_to_word' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {current.options.map((word, i) => {
            const isCorrect = word === current.answer;
            return (
              <div
                key={word}
                className={cn(
                  'rounded-2xl border-2 px-4 py-4 flex items-center gap-3 transition-all',
                  revealed && isCorrect
                    ? 'bg-[#ECFDDF] border-[#58CC02] ring-2 ring-[#58CC02]/30'
                    : 'bg-white border-[#E2E8F0]'
                )}
              >
                <span
                  className={cn(
                    'w-9 h-9 rounded-xl font-display font-extrabold text-base flex items-center justify-center shrink-0',
                    revealed && isCorrect
                      ? 'bg-[#58CC02] text-white'
                      : 'bg-[#F1F5F9] text-[#475569]'
                  )}
                >
                  {LETTERS[i]}
                </span>
                <span
                  className={cn(
                    'font-display font-extrabold text-xl sm:text-2xl',
                    revealed && isCorrect ? 'text-[#166534]' : 'text-[#1E293B]'
                  )}
                  lang="en-GB"
                >
                  {word}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {current.kind === 'picture_to_word' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 aspect-[4/3] max-h-[38vh] w-full rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(current.imageUrl)}
              alt="Picture prompt"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((word, i) => {
              const isCorrect = word === current.answer;
              return (
                <div
                  key={word}
                  className={cn(
                    'rounded-2xl border-2 px-4 py-4 flex items-center gap-3',
                    revealed && isCorrect
                      ? 'bg-[#ECFDDF] border-[#58CC02] ring-2 ring-[#58CC02]/30'
                      : 'bg-white border-[#E2E8F0]'
                  )}
                >
                  <span
                    className={cn(
                      'w-9 h-9 rounded-xl font-display font-extrabold text-base flex items-center justify-center shrink-0',
                      revealed && isCorrect
                        ? 'bg-[#58CC02] text-white'
                        : 'bg-[#F1F5F9] text-[#475569]'
                    )}
                  >
                    {LETTERS[i]}
                  </span>
                  <span
                    className={cn(
                      'font-display font-extrabold text-xl sm:text-2xl',
                      revealed && isCorrect ? 'text-[#166534]' : 'text-[#1E293B]'
                    )}
                    lang="en-GB"
                  >
                    {word}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {current.kind === 'fill_in_blank' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-4">
            {current.imageUrl && (
              <div className="w-48 aspect-[4/3] rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-2 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMediaUrl(current.imageUrl)}
                  alt="Fill in blank visual"
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="flex-1 rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-5 w-full">
              <p
                className="font-display font-extrabold text-2xl sm:text-4xl text-[#0369A1] leading-relaxed"
                lang="en-GB"
              >
                {revealed
                  ? current.sentenceWithBlank.split(/(_{2,})/).map((part, idx) =>
                      /^_{2,}$/.test(part) ? (
                        <span
                          key={idx}
                          className="inline-block mx-1 px-3 py-0.5 rounded-xl bg-[#ECFDDF] border-2 border-[#58CC02] text-[#166534] align-baseline"
                        >
                          {current.acceptedAnswers[0]}
                        </span>
                      ) : (
                        <React.Fragment key={idx}>{part}</React.Fragment>
                      )
                    )
                  : current.sentenceWithBlank}
              </p>
            </div>
          </div>

          {current.wordBank && current.wordBank.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-extrabold text-[#64748B] uppercase">Gợi ý từ:</span>
              {current.wordBank.map((w) => {
                const isAns = current.acceptedAnswers.some(
                  (a) => a.toLowerCase() === w.toLowerCase()
                );
                return (
                  <span
                    key={w}
                    className={cn(
                      'px-4 py-2 rounded-2xl border-2 font-display font-extrabold text-xl',
                      revealed && isAns
                        ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534]'
                        : 'bg-white border-[#CBD5E1] text-[#1E293B]'
                    )}
                    lang="en-GB"
                  >
                    {w}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {current.kind === 'reorder_words' && (
        <div className="space-y-4">
          {current.hintVi && (
            <p className="text-base sm:text-lg font-bold text-[#64748B]">
              💡 Gợi ý nghĩa: <strong>{current.hintVi}</strong>
            </p>
          )}
          <div className="flex flex-wrap gap-2.5 p-4 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0]">
            {current.chunks.map((chunk, i) => (
              <span
                key={`${chunk}-${i}`}
                className="px-4 py-2.5 rounded-2xl bg-white border-2 border-[#BAE6FD] font-display font-extrabold text-xl sm:text-2xl text-[#0369A1] shadow-xs"
                lang="en-GB"
              >
                {chunk}
              </span>
            ))}
          </div>
          {revealed && (
            <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#58CC02] p-4">
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#166534]" lang="en-GB">
                ✅ {current.acceptedSentences[0]}
              </p>
            </div>
          )}
        </div>
      )}

      {current.kind === 'word_spelling' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {current.imageUrl && (
            <div className="md:col-span-5 aspect-[4/3] max-h-[36vh] rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getMediaUrl(current.imageUrl)}
                alt="Spelling visual"
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <div className={cn(current.imageUrl ? 'md:col-span-7' : 'md:col-span-12', 'space-y-4')}>
            <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#15803D] inline-flex items-center gap-2">
              <Languages className="w-6 h-6 shrink-0" /> {current.meaningVi}
            </p>
            {current.scrambledLetters && !revealed && (
              <div className="flex flex-wrap gap-2">
                {current.scrambledLetters.map((ch, i) => (
                  <span
                    key={`${ch}-${i}`}
                    className="w-12 h-12 rounded-xl bg-[#EFF6FF] border-2 border-[#BAE6FD] font-display font-extrabold text-2xl text-[#0369A1] flex items-center justify-center uppercase"
                  >
                    {ch}
                  </span>
                ))}
              </div>
            )}
            <div className="rounded-2xl bg-[#FFFDF7] border-2 border-dashed border-[#CBD5E1] p-4">
              <p className="font-display font-extrabold text-3xl sm:text-5xl tracking-widest text-[#1E293B]" lang="en-GB">
                {revealed
                  ? current.answer
                  : current.answer
                      .split('')
                      .map((c) => (c === ' ' ? '   ' : '_ '))
                      .join('')}
              </p>
            </div>
          </div>
        </div>
      )}

      {current.kind === 'match_pairs' && (
        <MatchPairsBoard pairs={current.pairs} revealed={revealed} />
      )}

      {current.kind === 'listen_number' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {current.items.map((item, i) => (
            <div
              key={item.id}
              className={cn(
                'rounded-2xl border-4 p-2.5 flex flex-col items-center gap-2 transition-all',
                revealed
                  ? 'bg-[#ECFDDF] border-[#58CC02]'
                  : 'bg-[#F8FAFC] border-[#E6ECF5]'
              )}
            >
              <div className="relative w-full aspect-[4/3] rounded-xl bg-white overflow-hidden p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMediaUrl(item.imageUrl)}
                  alt={item.label}
                  className="w-full h-full object-contain"
                />
                <span className="absolute top-1.5 left-1.5 w-8 h-8 rounded-xl bg-white border-2 border-[#CBD5E1] text-[#334155] font-display font-extrabold text-base flex items-center justify-center shadow-xs">
                  {LETTERS[i]}
                </span>
                <span
                  className={cn(
                    'absolute top-1.5 right-1.5 w-10 h-10 rounded-full font-display font-extrabold text-xl flex items-center justify-center border-2 shadow-sm',
                    revealed
                      ? 'bg-[#58CC02] text-white border-white scale-105'
                      : 'bg-white/95 text-[#94A3B8] border-[#CBD5E1]'
                  )}
                >
                  {revealed ? item.expectedOrder : '?'}
                </span>
              </div>
              {revealed && (
                <span
                  className="font-display font-extrabold text-base sm:text-lg text-center text-[#166534]"
                  lang="en-GB"
                >
                  #{item.expectedOrder} • {item.label}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {current.kind === 'reading_comprehension' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#FDE68A] p-4 sm:p-5 space-y-2">
            {current.passageTitle && (
              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#B45309]" lang="en-GB">
                📖 {current.passageTitle}
              </h3>
            )}
            <div className="flex flex-col md:flex-row gap-4 items-start">
              {current.passageImageUrl && (
                <div className="w-44 aspect-[4/3] rounded-xl bg-white border border-[#FDE68A] p-1.5 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(current.passageImageUrl)}
                    alt={current.passageTitle ?? 'Passage visual'}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <p
                className="font-display font-bold text-lg sm:text-2xl leading-relaxed text-[#1E293B] whitespace-pre-line"
                lang="en-GB"
              >
                {current.passageEn}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {current.subQuestions.map((sq, sIdx) => (
              <div
                key={sq.id}
                className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3.5 space-y-2"
              >
                <p className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]" lang="en-GB">
                  {sIdx + 1}. {sq.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {sq.options.map((opt, oIdx) => {
                    const isCorrect = opt.id === sq.answerId;
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          'rounded-xl border-2 px-3 py-2 font-display font-bold text-sm sm:text-base flex items-center gap-2 transition-all',
                          revealed && isCorrect
                            ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534]'
                            : 'bg-white border-[#E2E8F0] text-[#334155]'
                        )}
                      >
                        <span
                          className={cn(
                            'w-6 h-6 rounded-lg font-extrabold text-xs flex items-center justify-center shrink-0',
                            revealed && isCorrect
                              ? 'bg-[#58CC02] text-white'
                              : 'bg-[#F1F5F9] text-[#64748B]'
                          )}
                        >
                          {LETTERS[oIdx] ?? opt.id.toUpperCase()}
                        </span>
                        <span lang="en-GB">{opt.text}</span>
                      </div>
                    );
                  })}
                </div>
                {revealed && (
                  <p className="text-xs sm:text-sm font-bold text-[#15803D] pt-0.5">
                    💡 {sq.explanationVi}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Khung Chốt đáp án & Giải thích */}
      {revealed && (
        <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] px-4 py-3 flex items-start gap-2.5">
          <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-display font-extrabold text-base sm:text-lg text-[#166534]">
              Giải thích cho cả lớp: {current.explanationVi}
            </p>
            {'transcript' in current && current.transcript && (
              <p className="text-sm sm:text-base font-bold text-[#15803D]" lang="en-GB">
                🔊 Tapescript: &ldquo;{current.transcript}&rdquo;
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ClassroomQuizStage({
  unit,
  keyboardDisabled,
}: {
  unit: UnitData;
  keyboardDisabled?: boolean;
}) {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const items = useMemo(() => {
    if (tierFilter === 'all') return unit.exercises;
    const subset = unit.exercises.filter((e) => e.tier === tierFilter);
    return subset.length > 0 ? subset : unit.exercises;
  }, [unit.exercises, tierFilter]);

  const safeIdx = Math.min(idx, Math.max(0, items.length - 1));
  const current = items[safeIdx];

  const goNext = useCallback(() => {
    if (items.length === 0) return;
    audioManager.stop();
    audioManager.playSfx('pop');
    setIdx((i) => (i + 1) % items.length);
    setRevealed(false);
  }, [items.length]);

  const goPrev = useCallback(() => {
    if (items.length === 0) return;
    audioManager.stop();
    audioManager.playSfx('pop');
    setIdx((i) => (i - 1 + items.length) % items.length);
    setRevealed(false);
  }, [items.length]);

  const toggleReveal = useCallback(() => {
    setRevealed((prev) => {
      if (!prev) audioManager.playSfx('correct');
      return !prev;
    });
  }, []);

  // Phím tắt bút trình chiếu cho Chữa bài tập
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (keyboardDisabled) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.code === 'Space') {
        e.preventDefault();
        toggleReveal();
      } else if (e.key.toLowerCase() === 'a' && current) {
        const audioUrl = getExerciseAudioUrl(current);
        if (audioUrl) {
          e.preventDefault();
          void audioManager.playClip(audioUrl);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardDisabled, goNext, goPrev, toggleReveal, current]);

  if (!current) {
    return (
      <div className="max-w-4xl w-full mx-auto rounded-3xl bg-white border-4 border-[#E6ECF5] p-8 text-center">
        <p className="font-display font-extrabold text-2xl text-[#64748B]">
          Unit này chưa có bài tập luyện tập để trình chiếu.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl w-full mx-auto space-y-3.5">
      {/* Thanh lọc mức độ + Bộ đếm câu */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white p-0.5 border-2 border-[#E6ECF5]">
            {(
              [
                { id: 'all' as const, label: `Tất cả (${unit.exercises.length})` },
                {
                  id: 'standard' as const,
                  label: `Cơ bản (${unit.exercises.filter((e) => e.tier === 'standard').length})`,
                },
                {
                  id: 'advance' as const,
                  label: `Thử thách (${unit.exercises.filter((e) => e.tier === 'advance').length})`,
                },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  audioManager.stop();
                  setTierFilter(opt.id);
                  setIdx(0);
                  setRevealed(false);
                }}
                className={cn(
                  'min-h-[34px] px-3 rounded-lg font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-colors',
                  tierFilter === opt.id
                    ? 'bg-[#0EA5E9] text-white'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span
            className={cn(
              'px-3 py-1 rounded-full font-display font-extrabold text-xs sm:text-sm border',
              current.tier === 'advance'
                ? 'bg-[#FFF7ED] border-[#FED7AA] text-[#C2410C]'
                : 'bg-[#EFF6FF] border-[#BAE6FD] text-[#0369A1]'
            )}
          >
            {current.tier === 'advance' ? '🔥 Thử thách' : '⭐ Cơ bản'} • {current.cognitiveLevel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-display font-extrabold text-base text-[#475569]">
            Câu {safeIdx + 1} / {items.length}
          </span>
          <button
            type="button"
            onClick={toggleReveal}
            className={cn(
              'min-h-[40px] px-4 rounded-xl border-2 font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all',
              revealed
                ? 'bg-[#58CC02] border-[#46A302] text-white'
                : 'bg-[#FEFCE8] border-[#FDE047] text-[#854D0E] hover:bg-[#FEF08A]'
            )}
          >
            {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {revealed ? 'Ẩn đáp án' : 'Chốt đáp án (Space)'}
          </button>
        </div>
      </div>

      {/* Khung câu hỏi chính cỡ lớn */}
      <ClassroomExerciseCard item={current} revealed={revealed} />

      {/* Thanh chuyển câu */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goPrev}
          className="min-h-[48px] px-5 rounded-2xl bg-white border-2 border-b-4 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-extrabold text-base sm:text-lg text-[#1E293B] inline-flex items-center gap-2 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" /> Câu trước
        </button>
        <p className="hidden md:block text-xs font-bold text-[#94A3B8]">
          Phím tắt: ← / → chuyển câu • Space chốt/ẩn đáp án • A nghe audio • R gọi tên • T bấm giờ
        </p>
        <button
          type="button"
          onClick={goNext}
          className="min-h-[48px] px-5 rounded-2xl bg-[#0EA5E9] border-b-4 border-[#0284C7] hover:bg-[#38BDF8] font-display font-extrabold text-base sm:text-lg text-white inline-flex items-center gap-2 cursor-pointer"
        >
          Câu tiếp <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

function MatchPairsBoard({
  pairs,
  revealed,
}: {
  pairs: Array<{
    id: string;
    left: string;
    right: string;
    leftImageUrl?: string;
    leftAudioUrl?: string;
  }>;
  revealed: boolean;
}) {
  // Xáo trộn cố định cột phải (xoay vòng 1 bậc) để học sinh nối trước khi chốt đáp án
  const shuffledRight = useMemo(() => {
    if (pairs.length <= 1) return pairs;
    return [...pairs.slice(1), pairs[0]];
  }, [pairs]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2.5">
        <p className="text-xs font-extrabold uppercase text-[#0284C7]">Cột A (1 – {pairs.length})</p>
        {pairs.map((p, idx) => (
          <div
            key={p.id}
            className="rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-[#0284C7] text-white font-display font-extrabold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="font-display font-extrabold text-lg sm:text-xl text-[#0F172A]" lang="en-GB">
                {p.left}
              </span>
            </div>
            {p.leftAudioUrl && (
              <button
                type="button"
                onClick={() => void audioManager.playClip(p.leftAudioUrl!, { fallbackText: p.left })}
                className="w-9 h-9 rounded-xl bg-white text-[#0284C7] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label={`Nghe ${p.left}`}
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="space-y-2.5">
        <p className="text-xs font-extrabold uppercase text-[#15803D]">
          {revealed ? 'Đáp án nối đúng' : 'Cột B (Chọn ghép cặp)'}
        </p>
        {(revealed ? pairs : shuffledRight).map((p, idx) => (
          <div
            key={p.id}
            className={cn(
              'rounded-2xl border-2 px-4 py-3 flex items-center gap-2.5',
              revealed
                ? 'bg-[#ECFDDF] border-[#58CC02]'
                : 'bg-[#FFF7ED] border-[#FED7AA]'
            )}
          >
            <span
              className={cn(
                'w-8 h-8 rounded-lg font-display font-extrabold flex items-center justify-center shrink-0 text-white',
                revealed ? 'bg-[#58CC02]' : 'bg-[#EA580C]'
              )}
            >
              {revealed ? `${idx + 1}` : LETTERS[idx]}
            </span>
            <span className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
              {p.right}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
