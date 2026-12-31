'use client';

import React, { useState } from 'react';
import { Lightbulb, MessageCircle, Volume2 } from 'lucide-react';
import type { SentencePattern } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { cn } from '@/lib/cn';

interface SentenceBuilderProps {
  patterns: SentencePattern[];
}

export function SentenceBuilder({ patterns }: SentenceBuilderProps) {
  const [activePatternIdx, setActivePatternIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(0);

  const pattern = patterns[activePatternIdx];
  if (!pattern) return null;

  const primarySlot = pattern.slots[0];
  const activeOption = primarySlot?.options[selectedOptionIdx] ?? primarySlot?.options[0];

  const handleSelectOption = (idx: number) => {
    setSelectedOptionIdx(idx);
    audioManager.playSfx('pop');
    const opt = primarySlot?.options[idx];
    if (opt?.audioUrl) {
      void audioManager.playClip(opt.audioUrl, { fallbackText: opt.answerEn ?? opt.en });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Compact 1-Row 50/50 Lesson Tabs */}
      <div className="grid grid-cols-2 gap-2.5 bg-[#FFF7ED] p-1.5 rounded-2xl border-2 border-[#FED7AA]">
        {patterns.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              setActivePatternIdx(idx);
              setSelectedOptionIdx(0);
            }}
            className={cn(
              'min-h-[46px] px-3 py-2 rounded-xl font-display font-extrabold text-base sm:text-lg cursor-pointer transition-all',
              idx === activePatternIdx
                ? 'bg-[#FF8A3D] text-white shadow-sm'
                : 'text-[#9A3412] hover:bg-white/60'
            )}
          >
            Lesson {p.lesson}
          </button>
        ))}
      </div>

      {/* Formula + Interactive Builder (Compact Viewport on Mobile!) */}
      <SurfaceCard className="p-4 sm:p-6 space-y-4">
        <div>
          <span className="inline-block px-3 py-0.5 rounded-full bg-[#FFF7ED] text-[#EA580C] font-display font-bold text-xs sm:text-sm mb-1">
            Mẫu câu trọng tâm Lesson {pattern.lesson}
          </span>
          <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B] leading-snug">
            {pattern.titleVi}
          </h3>
        </div>

        {/* Compact 4-Card Selector Right ABOVE Live Q&A — Zero Scrolling Needed! */}
        {primarySlot && (
          <div className="space-y-2">
            <p className="font-display font-bold text-sm text-[#64748B]">
              👇 Chạm chọn tranh để ghép câu & nghe giọng SGK ngay:
            </p>
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {primarySlot.options.map((opt, idx) => {
                const selected = idx === selectedOptionIdx;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    className={cn(
                      'p-1.5 sm:p-2.5 rounded-2xl border-2 border-b-4 text-center transition-all cursor-pointer flex flex-col gap-1.5',
                      selected
                        ? 'bg-[#EFF6FF] border-[#1CB0F6] ring-2 ring-[#1CB0F6]/30 -translate-y-0.5'
                        : 'bg-white border-[#E6ECF5] hover:border-[#94A3B8]'
                    )}
                  >
                    {opt.imageUrl && (
                      <div className="aspect-[3/2] w-full rounded-xl overflow-hidden bg-[#F8FAFC]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getMediaUrl(opt.imageUrl)}
                          alt={opt.en}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <span className="font-display font-bold text-[11px] sm:text-sm text-[#1E293B] leading-tight line-clamp-2">
                      {opt.en}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Q&A Display */}
        {activeOption && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-center rounded-3xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3.5 sm:p-5">
            <div className="md:col-span-2 space-y-3">
              <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#BFDBFE] p-3.5 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  Câu hỏi (Question)
                </p>
                <p className="font-display font-bold text-lg sm:text-2xl text-[#1E293B] leading-snug">
                  {activeOption.questionEn ?? pattern.questionTemplate}
                </p>
                {activeOption.questionAudioUrl && (
                  <AudioPlayButton
                    audioUrl={activeOption.questionAudioUrl}
                    fallbackText={activeOption.questionEn ?? pattern.questionTemplate}
                    label="Nghe câu hỏi"
                    size="sm"
                  />
                )}
              </div>

              <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-3.5 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#C2410C]">
                  Câu trả lời (Answer)
                </p>
                <p className="font-display font-bold text-lg sm:text-2xl text-[#1E293B] leading-snug">
                  {activeOption.answerEn ?? pattern.answerTemplate}
                </p>
                <p className="text-sm sm:text-base font-semibold text-[#64748B]">
                  → {activeOption.vi}
                </p>
                {activeOption.audioUrl && (
                  <AudioPlayButton
                    audioUrl={activeOption.audioUrl}
                    fallbackText={activeOption.answerEn ?? activeOption.en}
                    label="Nghe câu trả lời"
                    size="sm"
                  />
                )}
              </div>
            </div>

            {activeOption.imageUrl && (
              <div className="hidden md:flex flex-col items-center justify-center">
                <div className="w-full aspect-[3/2] rounded-2xl overflow-hidden bg-white border-2 border-[#E6ECF5] shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(activeOption.imageUrl)}
                    alt={activeOption.en}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Grammar Tip */}
        <div className="flex items-start gap-2.5 rounded-2xl bg-[#FEFCE8] border-2 border-[#FDE047] p-3.5">
          <Lightbulb className="w-5 h-5 text-[#CA8A04] shrink-0 mt-0.5" />
          <p className="text-sm sm:text-base font-bold text-[#854D0E]">
            Mẹo nhớ: <span className="font-semibold">{pattern.grammarTipVi}</span>
          </p>
        </div>
      </SurfaceCard>

      <LessonDialogue pattern={pattern} />
    </div>
  );
}

export function LessonDialogue({ pattern }: { pattern: SentencePattern }) {
  return pattern.dialogues.length > 0 ? (
        <SurfaceCard className="p-4 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-[#1CB0F6]" />
            <h4 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
              Hội thoại SGK (Chạm để nghe)
            </h4>
          </div>

          <div className="space-y-2.5">
            {pattern.dialogues.map((line, i) => {
              const isRight = i % 2 === 1;
              return (
                <div
                  key={`${pattern.id}-d-${i}`}
                  className={cn('flex', isRight ? 'justify-end' : 'justify-start')}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void audioManager.playClip(line.audioUrl, { fallbackText: line.en })
                    }
                    className={cn(
                      'max-w-[92%] sm:max-w-[78%] text-left rounded-2xl sm:rounded-3xl p-3.5 border-2 transition-all cursor-pointer active:scale-[0.99]',
                      isRight
                        ? 'bg-[#ECFDDF] border-[#BBF7D0]'
                        : 'bg-[#EFF6FF] border-[#BFDBFE]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 mb-0.5">
                      <span className="font-display font-extrabold text-xs sm:text-sm text-[#1D4ED8]">
                        {line.speaker}
                      </span>
                      <Volume2 className="w-4 h-4 text-[#1CB0F6] shrink-0" />
                    </div>
                    <p className="font-bold text-base sm:text-lg text-[#1E293B] leading-snug">
                      {line.en}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[#64748B] mt-0.5">
                      {line.vi}
                    </p>
                  </button>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
  ) : null;
}
