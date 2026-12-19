'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Mic } from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { MascotCompanion } from '@/components/gamification/MascotCompanion';
import { LocalVoiceRecorder } from './LocalVoiceRecorder';
import { cn } from '@/lib/cn';

export function SpeakingStudioClient({ units }: { units: UnitData[] }) {
  const [selectedUnitId, setSelectedUnitId] = useState(units[0]?.id ?? 'unit-01');
  const [cardIdx, setCardIdx] = useState(0);
  const [practicedCount, setPracticedCount] = useState(0);

  const unit = units.find((u) => u.id === selectedUnitId) ?? units[0];
  if (!unit) return null;

  // Build speaking cards from Unit patterns (Lesson 1 & 2 options)
  const cards = unit.patterns.flatMap((p) =>
    (p.slots[0]?.options ?? []).map((opt) => ({
      id: `${p.id}-${opt.id}`,
      lesson: p.lesson,
      imageUrl: opt.imageUrl ?? unit.vocab[0]?.imageUrl ?? '',
      questionEn: opt.questionEn ?? p.questionTemplate,
      answerEn: opt.answerEn ?? p.answerTemplate,
      vi: opt.vi,
      questionAudioUrl: opt.questionAudioUrl,
      answerAudioUrl: opt.audioUrl ?? unit.vocab[0]?.audioUrl ?? '',
    }))
  );

  const current = cards[cardIdx] ?? cards[0];

  const handleSelectUnit = (uid: string) => {
    setSelectedUnitId(uid);
    setCardIdx(0);
  };

  return (
    <div className="space-y-4">
      {/* Unit Selector Strip */}
      <SurfaceCard className="p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] inline-flex items-center gap-1.5">
            <Mic className="w-4 h-4 text-[#7C3AED]" /> Chọn Unit để luyện Nghe – Nhắc lại &amp; Ghi âm:
          </p>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#F5F3FF] text-[#6D28D9]">
            Đã luyện {practicedCount} lượt hôm nay
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {units.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => handleSelectUnit(u.id)}
              className={cn(
                'px-3.5 py-2 rounded-2xl border-2 font-display font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer transition-all',
                selectedUnitId === u.id
                  ? 'bg-[#7C3AED] text-white border-[#6D28D9]'
                  : 'bg-white text-[#475569] border-[#E6ECF5] hover:border-[#94A3B8]'
              )}
            >
              {u.icon} U{u.number}: {u.titleEn}
            </button>
          ))}
        </div>
      </SurfaceCard>

      {current && (
        <SurfaceCard className="p-4 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-[#F5F3FF] text-[#6D28D9] font-display font-bold text-xs sm:text-sm">
              Unit {unit.number} • Lesson {current.lesson} • Thẻ {cardIdx + 1}/{cards.length}
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#64748B]">{current.vi}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {current.imageUrl && (
              <div className="md:col-span-5 aspect-[4/3] rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-2.5">
                <img
                  src={getMediaUrl(current.imageUrl)}
                  alt={current.answerEn}
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <div className="md:col-span-7 space-y-3.5">
              <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#BAE6FD] p-3.5 space-y-2">
                <span className="text-xs font-extrabold uppercase text-[#0284C7]">
                  1. Nghe câu hỏi mẫu SGK:
                </span>
                <p className="font-display font-extrabold text-lg sm:text-2xl text-[#0369A1]">
                  ❓ {current.questionEn}
                </p>
                {current.questionAudioUrl && (
                  <AudioPlayButton
                    audioUrl={current.questionAudioUrl}
                    fallbackText={current.questionEn}
                    size="sm"
                    showSlow={false}
                    label="Nghe câu hỏi"
                  />
                )}
              </div>

              <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] p-3.5 space-y-2">
                <span className="text-xs font-extrabold uppercase text-[#15803D]">
                  2. Nghe &amp; đọc to câu trả lời mẫu:
                </span>
                <p className="font-display font-extrabold text-lg sm:text-2xl text-[#166534]">
                  💬 {current.answerEn}
                </p>
                <AudioPlayButton
                  audioUrl={current.answerAudioUrl}
                  fallbackText={current.answerEn}
                  size="sm"
                  showSlow={true}
                  label="Nghe mẫu SGK"
                />
              </div>
            </div>
          </div>

          {/* Local Safe Voice Recorder + Optional Speech Recognition */}
          <LocalVoiceRecorder
            targetSentence={current.answerEn}
            onPracticeDone={() => setPracticedCount((c) => c + 1)}
          />

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <KidButton
              variant="ghost"
              size="md"
              onClick={() => setCardIdx((i) => (i - 1 + cards.length) % cards.length)}
            >
              <ChevronLeft className="w-5 h-5" /> Thẻ trước
            </KidButton>
            <MascotCompanion
              mood={practicedCount > 0 ? 'cheer' : 'happy'}
              size="sm"
              message="Nghe mẫu 1 lần rồi bấm ghi âm giọng con nha!"
              className="hidden sm:inline-flex"
            />
            <KidButton
              variant="primary"
              size="md"
              onClick={() => setCardIdx((i) => (i + 1) % cards.length)}
            >
              Thẻ tiếp <ChevronRight className="w-5 h-5" />
            </KidButton>
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
