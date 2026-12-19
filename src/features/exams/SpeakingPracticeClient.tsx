'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, MessageCircle, Image as ImageIcon, Mic, Sparkles } from 'lucide-react';
import type { SpeakingPracticeSet } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { LocalVoiceRecorder } from '@/features/speaking/LocalVoiceRecorder';
import { cn } from '@/lib/cn';

export function SpeakingPracticeClient({ sets }: { sets: SpeakingPracticeSet[] }) {
  const [selectedSem, setSelectedSem] = useState<'hk1' | 'hk2'>('hk1');
  const [partTab, setPartTab] = useState<'p1' | 'p2' | 'p3'>('p1');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const currentSet = sets.find((s) => s.semester === selectedSem) ?? sets[0];
  if (!currentSet) return null;

  const toggleReveal = (id: string) => {
    setRevealed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      <SurfaceCard className="bg-gradient-to-r from-[#F5F3FF] via-white to-[#EFF6FF] border-[#DDD6FE] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#DDD6FE] text-xs font-extrabold text-[#6D28D9]">
              <Mic className="w-3.5 h-3.5" /> Tự luyện Nói riêng (không cộng vào bài thi 10đ)
            </span>
            <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B] mt-1">
              {currentSet.titleVi}
            </h3>
            <p className="text-sm font-semibold text-[#475569]">{currentSet.subtitleVi}</p>
          </div>

          <div className="inline-flex bg-white p-1 rounded-2xl border-2 border-[#E6ECF5]">
            <button
              type="button"
              onClick={() => setSelectedSem('hk1')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl font-display font-extrabold text-sm cursor-pointer',
                selectedSem === 'hk1' ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
              )}
            >
              Speaking CK1
            </button>
            <button
              type="button"
              onClick={() => setSelectedSem('hk2')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl font-display font-extrabold text-sm cursor-pointer',
                selectedSem === 'hk2' ? 'bg-[#FF8A3D] text-white' : 'text-[#64748B]'
              )}
            >
              Speaking CK2
            </button>
          </div>
        </div>

        {/* 3 Parts Selector */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setPartTab('p1')}
            className={cn(
              'min-h-[46px] px-2 py-2 rounded-xl font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 border-2 cursor-pointer',
              partTab === 'p1'
                ? 'bg-[#7C3AED] text-white border-[#6D28D9]'
                : 'bg-white text-[#475569] border-[#E6ECF5]'
            )}
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>P1. Khởi động</span>
          </button>
          <button
            type="button"
            onClick={() => setPartTab('p2')}
            className={cn(
              'min-h-[46px] px-2 py-2 rounded-xl font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 border-2 cursor-pointer',
              partTab === 'p2'
                ? 'bg-[#7C3AED] text-white border-[#6D28D9]'
                : 'bg-white text-[#475569] border-[#E6ECF5]'
            )}
          >
            <ImageIcon className="w-4 h-4 shrink-0" />
            <span>P2. Thẻ tranh</span>
          </button>
          <button
            type="button"
            onClick={() => setPartTab('p3')}
            className={cn(
              'min-h-[46px] px-2 py-2 rounded-xl font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 border-2 cursor-pointer',
              partTab === 'p3'
                ? 'bg-[#7C3AED] text-white border-[#6D28D9]'
                : 'bg-white text-[#475569] border-[#E6ECF5]'
            )}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>P3. Chủ đề</span>
          </button>
        </div>
      </SurfaceCard>

      {/* PART 1: WARM-UP */}
      {partTab === 'p1' && (
        <div className="space-y-3">
          {currentSet.part1Warmup.map((item, idx) => {
            const open = Boolean(revealed[item.id]);
            return (
              <SurfaceCard key={item.id} className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-extrabold text-[#7C3AED] uppercase">
                      Câu hỏi {idx + 1} • {item.unitRef.toUpperCase()}
                    </span>
                    <p className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
                      {item.questionEn}
                    </p>
                    <p className="text-sm font-semibold text-[#64748B]">{item.questionVi}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.audioUrl && (
                      <AudioPlayButton
                        audioUrl={item.audioUrl}
                        fallbackText={item.questionEn}
                        size="sm"
                        showSlow={false}
                        label="Nghe"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => toggleReveal(item.id)}
                      className="min-h-[44px] px-3.5 rounded-2xl bg-[#F5F3FF] text-[#6D28D9] border-2 border-[#DDD6FE] font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {open ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {open ? 'Ẩn gợi ý' : 'Xem gợi ý'}
                    </button>
                  </div>
                </div>
                {open && (
                  <div className="rounded-2xl bg-[#F7FEE7] border-2 border-[#BBF7D0] p-3.5">
                    <p className="text-xs font-extrabold text-[#15803D] mb-0.5">
                      💬 Câu trả lời mẫu (con tự nói to theo nhé!):
                    </p>
                    <p className="font-display font-bold text-base sm:text-lg text-[#1E293B]">
                      {item.sampleAnswerEn}
                    </p>
                  </div>
                )}
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* PART 2: DESCRIBE PICTURES */}
      {partTab === 'p2' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {currentSet.part2Pictures.map((card, idx) => {
            const open = Boolean(revealed[card.id]);
            return (
              <SurfaceCard key={card.id} className="p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5]">
                    <img
                      src={getMediaUrl(card.imageUrl)}
                      alt={card.promptEn}
                      loading="lazy"
                      className="w-full h-full object-contain p-2"
                    />
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-white/95 border border-[#E6ECF5] text-xs font-extrabold text-[#1E293B]">
                      Thẻ tranh #{idx + 1}
                    </span>
                  </div>
                  <div>
                    <p className="font-display font-extrabold text-lg text-[#1E293B]">
                      {card.promptEn}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
                      {card.promptVi}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    {card.audioUrl && (
                      <AudioPlayButton
                        audioUrl={card.audioUrl}
                        fallbackText={card.sampleAnswerEn}
                        size="sm"
                        showSlow={false}
                        label="Nghe mẫu"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => toggleReveal(card.id)}
                      className="flex-1 min-h-[44px] px-3 rounded-2xl bg-[#F5F3FF] text-[#6D28D9] border-2 border-[#DDD6FE] font-display font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {open ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {open ? 'Ẩn đáp án mẫu' : 'Xem đáp án mẫu'}
                    </button>
                  </div>
                  {open && (
                    <div className="space-y-2">
                      <div className="rounded-xl bg-[#F7FEE7] border border-[#86EFAC] p-3 font-display font-bold text-base text-[#166534]">
                        💬 {card.sampleAnswerEn}
                      </div>
                      <LocalVoiceRecorder targetSentence={card.sampleAnswerEn} />
                    </div>
                  )}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* PART 3: TOPIC TALK */}
      {partTab === 'p3' && (
        <div className="space-y-4">
          {currentSet.part3Topics.map((topic) => {
            const open = Boolean(revealed[topic.id]);
            return (
              <SurfaceCard key={topic.id} className="p-4 sm:p-5 space-y-3">
                <div>
                  <span className="text-xs font-extrabold text-[#7C3AED] uppercase">
                    {topic.topicVi}
                  </span>
                  <h4 className="font-display font-extrabold text-xl text-[#1E293B] mt-0.5">
                    🎤 {topic.topicEn}
                  </h4>
                </div>

                <div className="rounded-2xl bg-[#F8FAFC] border border-[#E6ECF5] p-3.5 space-y-1.5">
                  <p className="text-xs font-extrabold text-[#475569] uppercase">
                    Câu hỏi gợi ý để con nói 4–5 câu:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-sm sm:text-base font-bold text-[#1E293B]">
                    {topic.guidingQuestions.map((gq, i) => (
                      <li key={i}>{gq}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => toggleReveal(topic.id)}
                  className="min-h-[44px] px-4 rounded-2xl bg-[#F5F3FF] text-[#6D28D9] border-2 border-[#DDD6FE] font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {open ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  {open ? 'Ẩn bài nói mẫu' : 'Xem bài nói mẫu'}
                </button>

                {open && (
                  <div className="rounded-2xl bg-[#F7FEE7] border-2 border-[#86EFAC] p-4 space-y-1">
                    <p className="text-xs font-extrabold text-[#15803D]">
                      🌟 Bài nói mẫu tham khảo (con đọc to và thay bằng thông tin của mình nhé!):
                    </p>
                    <p className="font-body font-bold text-base sm:text-lg leading-relaxed text-[#1E293B]">
                      {topic.sampleTalkEn}
                    </p>
                  </div>
                )}
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

