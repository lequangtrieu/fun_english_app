'use client';

import React, { useState } from 'react';
import { Volume2, BookOpen, MessageSquareText, AudioLines, Sparkles } from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { cn } from '@/lib/cn';

/**
 * Interactive Mobile-First Unit Cheat Sheet (Replaces wide 16:9 static poster image).
 * Organized into 4 joyful vertical color-coded blocks mirroring the textbook poster,
 * with large readable text and instant 1-tap studio SGK audio playback!
 */
export function UnitCheatSheet({ unit }: { unit: UnitData }) {
  const [playingId, setPlayingId] = useState<string | null>(null);

  const l1Vocab = unit.vocab.filter((v) => v.lesson === 1);
  const l2Vocab = unit.vocab.filter((v) => v.lesson !== 1);

  const play = (id: string, url: string, fallbackText: string) => {
    void audioManager.playClip(url, {
      fallbackText,
      onStart: () => setPlayingId(id),
      onEnd: () => setPlayingId((curr) => (curr === id ? null : curr)),
      onError: () => setPlayingId((curr) => (curr === id ? null : curr)),
    });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#E0F2FE] via-[#FFFDF7] to-[#FEF3C7] border-2 border-[#BAE6FD] p-4 sm:p-5 text-center space-y-1">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-[#BAE6FD] font-display font-bold text-xs sm:text-sm text-[#0369A1]">
          <Sparkles className="w-3.5 h-3.5" /> Chạm vào bất kỳ từ hay câu nào để nghe phát âm SGK!
        </span>
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
          {unit.icon} Unit {unit.number}: {unit.titleEn}
        </h2>
        <p className="text-sm sm:text-base font-bold text-[#64748B]">{unit.titleVi}</p>
      </div>

      {/* Block 1 & 2: Vocabulary Lesson 1 & Lesson 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Lesson 1 Vocab Block */}
        <section className="rounded-3xl bg-white border-2 border-[#FDBA74] shadow-[0_5px_0_0_rgba(253,186,116,0.45)] overflow-hidden">
          <div className="bg-[#FF8A3D] text-white px-4 py-2.5 flex items-center gap-2 font-display font-extrabold text-lg">
            <BookOpen className="w-5 h-5" />
            <span>Từ vựng Lesson 1</span>
          </div>
          <div className="p-3.5 grid grid-cols-2 gap-2.5">
            {l1Vocab.map((v) => {
              const isPlaying = playingId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => play(v.id, v.audioUrl, v.word)}
                  className={cn(
                    'rounded-2xl border-2 p-2.5 text-left transition-all cursor-pointer active:scale-[0.98] flex flex-col gap-2 bg-[#FFFDF7]',
                    isPlaying
                      ? 'border-[#1CB0F6] bg-[#EFF6FF] ring-2 ring-[#1CB0F6]/30'
                      : 'border-[#E6ECF5] hover:border-[#FF8A3D]/60'
                  )}
                >
                  <div className="relative aspect-[3/2] w-full rounded-xl overflow-hidden bg-white border border-[#E6ECF5]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getMediaUrl(v.imageUrl)}
                      alt={v.word}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={cn(
                        'absolute bottom-1.5 right-1.5 w-8 h-8 rounded-full flex items-center justify-center shadow-sm',
                        isPlaying ? 'bg-[#1CB0F6] text-white animate-pulse' : 'bg-white/95 text-[#1CB0F6]'
                      )}
                    >
                      <Volume2 className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="px-0.5">
                    <p className="font-display font-extrabold text-base sm:text-lg text-[#1E293B] leading-tight">
                      {v.word}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#64748B] leading-snug mt-0.5">
                      {v.meaningVi}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Lesson 2 Vocab Block */}
        <section className="rounded-3xl bg-white border-2 border-[#C4B5FD] shadow-[0_5px_0_0_rgba(196,181,253,0.45)] overflow-hidden">
          <div className="bg-[#8B5CF6] text-white px-4 py-2.5 flex items-center gap-2 font-display font-extrabold text-lg">
            <BookOpen className="w-5 h-5" />
            <span>Từ vựng Lesson 2</span>
          </div>
          <div className="p-3.5 grid grid-cols-2 gap-2.5">
            {l2Vocab.map((v) => {
              const isPlaying = playingId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => play(v.id, v.audioUrl, v.word)}
                  className={cn(
                    'rounded-2xl border-2 p-2.5 text-left transition-all cursor-pointer active:scale-[0.98] flex flex-col gap-2 bg-[#FFFDF7]',
                    isPlaying
                      ? 'border-[#1CB0F6] bg-[#EFF6FF] ring-2 ring-[#1CB0F6]/30'
                      : 'border-[#E6ECF5] hover:border-[#8B5CF6]/60'
                  )}
                >
                  <div className="relative aspect-[3/2] w-full rounded-xl overflow-hidden bg-white border border-[#E6ECF5]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getMediaUrl(v.imageUrl)}
                      alt={v.word}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={cn(
                        'absolute bottom-1.5 right-1.5 w-8 h-8 rounded-full flex items-center justify-center shadow-sm',
                        isPlaying ? 'bg-[#1CB0F6] text-white animate-pulse' : 'bg-white/95 text-[#8B5CF6]'
                      )}
                    >
                      <Volume2 className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="px-0.5">
                    <p className="font-display font-extrabold text-base sm:text-lg text-[#1E293B] leading-tight">
                      {v.word}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#64748B] leading-snug mt-0.5">
                      {v.meaningVi}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Block 3 & 4: Key Structures & Examples + Phonics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Key Structures Block */}
        <section className="rounded-3xl bg-white border-2 border-[#86EFAC] shadow-[0_5px_0_0_rgba(134,239,172,0.45)] overflow-hidden">
          <div className="bg-[#58CC02] text-white px-4 py-2.5 flex items-center gap-2 font-display font-extrabold text-lg">
            <MessageSquareText className="w-5 h-5" />
            <span>Mẫu câu trọng tâm (Structures)</span>
          </div>
          <div className="p-4 space-y-3.5">
            {unit.patterns.map((p) => {
              const sample = p.slots[0]?.options[0];
              const qId = `${p.id}-q`;
              const aId = `${p.id}-a`;
              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-[#F7FEE7] border-2 border-[#D9F99D] p-3.5 space-y-2.5"
                >
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#3F6212]">
                    Lesson {p.lesson} • {p.titleVi}
                  </p>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        sample?.questionAudioUrl &&
                        play(qId, sample.questionAudioUrl, sample.questionEn ?? p.questionTemplate)
                      }
                      className={cn(
                        'w-full text-left rounded-xl bg-white border-2 px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-all',
                        playingId === qId ? 'border-[#1CB0F6] bg-[#EFF6FF]' : 'border-[#E6ECF5]'
                      )}
                    >
                      <span className="font-display font-bold text-base sm:text-lg text-[#0369A1]">
                        Q: {p.questionTemplate}
                      </span>
                      <Volume2 className="w-5 h-5 text-[#1CB0F6] shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        sample?.audioUrl &&
                        play(aId, sample.audioUrl, sample.answerEn ?? p.answerTemplate)
                      }
                      className={cn(
                        'w-full text-left rounded-xl bg-white border-2 px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-all',
                        playingId === aId ? 'border-[#58CC02] bg-[#ECFDDF]' : 'border-[#E6ECF5]'
                      )}
                    >
                      <span className="font-display font-bold text-base sm:text-lg text-[#166534]">
                        A: {p.answerTemplate}
                      </span>
                      <Volume2 className="w-5 h-5 text-[#58CC02] shrink-0" />
                    </button>
                  </div>

                  {sample && (
                    <p className="text-sm font-semibold text-[#475569] px-1">
                      💬 Ví dụ: <strong className="text-[#1E293B]">{sample.questionEn}</strong> —{' '}
                      <strong className="text-[#1E293B]">{sample.answerEn}</strong>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Phonics & Quick Tips Block */}
        <section className="rounded-3xl bg-white border-2 border-[#FDE047] shadow-[0_5px_0_0_rgba(253,224,71,0.45)] overflow-hidden">
          <div className="bg-[#FFC800] text-[#1E293B] px-4 py-2.5 flex items-center gap-2 font-display font-extrabold text-lg">
            <AudioLines className="w-5 h-5" />
            <span>Trọng âm & Mẹo nhớ nhanh</span>
          </div>
          <div className="p-4 space-y-3.5">
            {unit.phonics.map((ph) => (
              <div key={ph.id} className="space-y-2.5">
                <p className="font-display font-bold text-base text-[#92400E] bg-[#FEFCE8] border border-[#FDE047] rounded-xl px-3 py-2">
                  📌 {ph.ruleVi}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ph.items.map((item, idx) => {
                    const pid = `${ph.id}-${idx}`;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => play(pid, item.audioUrl, item.text)}
                        className={cn(
                          'rounded-xl border-2 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-all bg-[#FFFDF7]',
                          playingId === pid
                            ? 'border-[#FFC800] bg-[#FEFCE8]'
                            : 'border-[#E6ECF5] hover:border-[#FFC800]'
                        )}
                      >
                        <div className="min-w-0">
                          <p className="font-display font-extrabold text-base text-[#1CB0F6] truncate">
                            {item.highlight}
                          </p>
                          <p className="text-xs sm:text-sm font-semibold text-[#64748B] truncate">
                            {item.text}
                          </p>
                        </div>
                        <Volume2 className="w-5 h-5 text-[#E0A800] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="space-y-2 pt-1">
              {unit.patterns.map((p) => (
                <div
                  key={`${p.id}-tip`}
                  className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-3.5 py-2.5 text-sm font-semibold text-[#1E40AF]"
                >
                  💡 <strong>Mẹo Lesson {p.lesson}:</strong> {p.grammarTipVi}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
