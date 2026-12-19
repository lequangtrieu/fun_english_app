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
    <div className="space-y-6">
      {/* Lesson tabs */}
      <div className="flex flex-wrap gap-2.5">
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
              'min-h-[48px] px-5 py-2.5 rounded-2xl font-display font-bold text-lg border-b-4 cursor-pointer transition-all',
              idx === activePatternIdx
                ? 'bg-[#FF8A3D] text-white border-[#E06B1F]'
                : 'bg-white text-[#64748B] border-[#E6ECF5] border-2 hover:text-[#1E293B]'
            )}
          >
            Lesson {p.lesson}: {p.titleVi}
          </button>
        ))}
      </div>

      {/* Formula + Interactive Builder */}
      <SurfaceCard className="space-y-5">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#FFF7ED] text-[#EA580C] font-display font-bold text-sm mb-2">
            Mẫu câu trọng tâm Lesson {pattern.lesson}
          </span>
          <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
            {pattern.titleVi}
          </h3>
        </div>

        {/* Live Q&A Display */}
        {activeOption && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center rounded-3xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-4 sm:p-5">
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#BFDBFE] p-4 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  Câu hỏi (Question)
                </p>
                <p className="font-display font-bold text-xl sm:text-2xl text-[#1E293B]">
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

              <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-4 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#C2410C]">
                  Câu trả lời (Answer)
                </p>
                <p className="font-display font-bold text-xl sm:text-2xl text-[#1E293B]">
                  {activeOption.answerEn ?? pattern.answerTemplate}
                </p>
                <p className="text-base font-semibold text-[#64748B]">→ {activeOption.vi}</p>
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
              <div className="flex flex-col items-center justify-center">
                <div className="w-full max-w-[320px] aspect-[3/2] rounded-2xl overflow-hidden bg-white border-2 border-[#E6ECF5] shadow-sm">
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

        {/* Slot Option Cards */}
        {primarySlot && (
          <div className="space-y-2.5">
            <p className="font-display font-bold text-base text-[#64748B]">
              👇 Chạm vào từng thẻ dưới đây để ghép câu & nghe phát âm chuẩn SGK:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {primarySlot.options.map((opt, idx) => {
                const selected = idx === selectedOptionIdx;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    className={cn(
                      'p-3 rounded-2xl border-2 border-b-4 text-left transition-all cursor-pointer flex flex-col gap-2',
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
                    <span className="font-display font-bold text-base text-[#1E293B] leading-snug">
                      {opt.en}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Grammar Tip */}
        <div className="flex items-start gap-3 rounded-2xl bg-[#FEFCE8] border-2 border-[#FDE047] p-4">
          <Lightbulb className="w-6 h-6 text-[#CA8A04] shrink-0 mt-0.5" />
          <p className="text-base font-bold text-[#854D0E]">
            Mẹo nhớ nhanh: <span className="font-semibold">{pattern.grammarTipVi}</span>
          </p>
        </div>
      </SurfaceCard>

      {/* SGK Dialogue */}
      {pattern.dialogues.length > 0 && (
        <SurfaceCard className="space-y-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-[#1CB0F6]" />
            <h4 className="font-display font-extrabold text-xl text-[#1E293B]">
              Hội thoại SGK (Chạm vào từng câu để nghe)
            </h4>
          </div>

          <div className="space-y-3">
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
                      'max-w-[90%] sm:max-w-[78%] text-left rounded-3xl p-4 border-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]',
                      isRight
                        ? 'bg-[#ECFDDF] border-[#BBF7D0]'
                        : 'bg-[#EFF6FF] border-[#BFDBFE]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <span className="font-display font-extrabold text-sm text-[#1D4ED8]">
                        {line.speaker}
                      </span>
                      <Volume2 className="w-4 h-4 text-[#1CB0F6] shrink-0" />
                    </div>
                    <p className="font-bold text-lg text-[#1E293B]">{line.en}</p>
                    <p className="text-sm font-semibold text-[#64748B] mt-0.5">{line.vi}</p>
                  </button>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
