'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Languages, Play, Square, Volume2 } from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { cn } from '@/lib/cn';

type LessonFilter = 'all' | 1 | 2;

interface ClassroomRoleplayStageProps {
  unit: UnitData;
  lessonFilter: LessonFilter;
  onChangeLessonFilter: (next: LessonFilter) => void;
  isActive: boolean;
  keyboardDisabled: boolean;
}

export function ClassroomRoleplayStage({
  unit,
  lessonFilter,
  onChangeLessonFilter,
  isActive,
  keyboardDisabled,
}: ClassroomRoleplayStageProps) {
  const findPatternIndex = useCallback(
    (lessonNum?: 1 | 2) => {
      if (!lessonNum) return 0;
      const idx = unit.patterns.findIndex((p) => p.lesson === lessonNum);
      return idx >= 0 ? idx : 0;
    },
    [unit.patterns]
  );

  const [rpLessonIdx, setRpLessonIdx] = useState(() =>
    findPatternIndex(lessonFilter === 1 || lessonFilter === 2 ? lessonFilter : undefined)
  );
  const [rpVisibleCount, setRpVisibleCount] = useState(1);
  const [rpMutedSide, setRpMutedSide] = useState<'none' | 'A' | 'B'>('none');
  const [rpShowVi, setRpShowVi] = useState(true);
  const [rpPlayingIdx, setRpPlayingIdx] = useState<number | null>(null);
  const rpPlayTokenRef = useRef(0);

  const stopDialogueAutoPlay = useCallback(() => {
    rpPlayTokenRef.current += 1;
    audioManager.stop();
    setRpPlayingIdx(null);
  }, []);

  useEffect(() => {
    if (!isActive) {
      stopDialogueAutoPlay();
    }
  }, [isActive, stopDialogueAutoPlay]);

  useEffect(() => {
    return () => {
      rpPlayTokenRef.current += 1;
      audioManager.stop();
    };
  }, []);

  useEffect(() => {
    if (lessonFilter === 1 || lessonFilter === 2) {
      stopDialogueAutoPlay();
      setRpLessonIdx(findPatternIndex(lessonFilter));
      setRpVisibleCount(1);
    }
  }, [lessonFilter, findPatternIndex, stopDialogueAutoPlay]);

  const rpPattern = unit.patterns[rpLessonIdx] ?? unit.patterns[0];
  const rpDialogues = rpPattern?.dialogues ?? [];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';
      if (isTyping || keyboardDisabled) return;

      if (e.key === 'ArrowRight' || e.code === 'Space') {
        e.preventDefault();
        setRpVisibleCount((c) => Math.min(rpDialogues.length, c + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setRpVisibleCount((c) => Math.max(1, c - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardDisabled, rpDialogues.length]);

  if (!rpPattern) return null;

  return (
    <div className="max-w-5xl w-full mx-auto my-auto space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex bg-[#ECFDDF] p-1 rounded-2xl border-2 border-[#86EFAC]">
          {unit.patterns.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                stopDialogueAutoPlay();
                audioManager.playSfx('pop');
                setRpLessonIdx(idx);
                setRpVisibleCount(1);
                onChangeLessonFilter(p.lesson === 1 || p.lesson === 2 ? p.lesson : 'all');
              }}
              className={cn(
                'min-h-[38px] px-4 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer',
                idx === rpLessonIdx ? 'bg-[#58CC02] text-white shadow-xs' : 'text-[#166534]'
              )}
            >
              Hội thoại Lesson {p.lesson}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white p-1 rounded-xl border-2 border-[#E6ECF5] text-xs sm:text-sm font-extrabold">
            {(
              [
                { id: 'none', label: 'Đủ 2 vai' },
                { id: 'A', label: '🎤 Tắt chữ Vai Trái' },
                { id: 'B', label: '🎤 Tắt chữ Vai Phải' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRpMutedSide(opt.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg cursor-pointer',
                  rpMutedSide === opt.id ? 'bg-[#7C3AED] text-white' : 'text-[#475569]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (rpPlayingIdx !== null) {
                stopDialogueAutoPlay();
                return;
              }
              if (rpDialogues.length === 0) return;
              const token = rpPlayTokenRef.current + 1;
              rpPlayTokenRef.current = token;
              setRpVisibleCount(rpDialogues.length);
              const playLineAt = (idx: number) => {
                if (rpPlayTokenRef.current !== token) return;
                if (idx >= rpDialogues.length) {
                  setRpPlayingIdx(null);
                  return;
                }
                const targetLine = rpDialogues[idx];
                setRpPlayingIdx(idx);
                void audioManager.playClip(targetLine.audioUrl, {
                  fallbackText: targetLine.en,
                  onEnd: () => playLineAt(idx + 1),
                  onError: () => playLineAt(idx + 1),
                });
              };
              playLineAt(0);
            }}
            className={cn(
              'min-h-[36px] px-3 rounded-xl border-2 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors',
              rpPlayingIdx !== null
                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                : 'bg-[#EFF6FF] border-[#BAE6FD] text-[#0369A1] hover:bg-[#DBEAFE]'
            )}
          >
            {rpPlayingIdx !== null ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" /> Dừng đọc
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" /> Nghe cả đoạn
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setRpShowVi((v) => !v)}
            className="min-h-[36px] px-3 rounded-xl bg-white border-2 border-[#E6ECF5] font-display font-bold text-xs sm:text-sm text-[#475569] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Languages className="w-4 h-4" /> {rpShowVi ? 'Ẩn dịch' : 'Hiện dịch'}
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-4 sm:p-7 space-y-3.5">
        {rpDialogues.slice(0, rpVisibleCount).map((line, i) => {
          const isRight = i % 2 === 1;
          const side: 'A' | 'B' = isRight ? 'B' : 'A';
          const isMuted = rpMutedSide === side;
          return (
            <div
              key={i}
              className={cn('flex items-start gap-3', isRight ? 'justify-end' : 'justify-start')}
            >
              <div
                onClick={() => {
                  stopDialogueAutoPlay();
                  void audioManager.playClip(line.audioUrl, { fallbackText: line.en });
                }}
                className={cn(
                  'max-w-[88%] rounded-3xl border-2 p-3.5 sm:p-5 cursor-pointer transition-all hover:scale-[1.01]',
                  isRight
                    ? 'bg-[#F7FEE7] border-[#86EFAC] rounded-tr-sm'
                    : 'bg-[#F0F9FF] border-[#BAE6FD] rounded-tl-sm',
                  rpPlayingIdx === i && 'ring-4 ring-[#1CB0F6] scale-[1.01]'
                )}
              >
                <div className="flex items-center justify-between gap-4 mb-1">
                  <span
                    className={cn(
                      'font-display font-extrabold text-xs sm:text-sm uppercase',
                      isRight ? 'text-[#15803D]' : 'text-[#0284C7]'
                    )}
                  >
                    {line.speaker} ({side === 'A' ? 'Vai Trái' : 'Vai Phải'})
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#64748B]">
                    <Volume2 className="w-4 h-4 text-[#1CB0F6]" /> Chạm để nghe
                  </span>
                </div>

                {isMuted ? (
                  <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#7C3AED] italic">
                    🎤 [Cả lớp / Học sinh đọc to vai này!]
                  </p>
                ) : (
                  <p
                    className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#1E293B] leading-snug"
                    lang="en-GB"
                  >
                    {line.en}
                  </p>
                )}

                {rpShowVi && (
                  <p className="text-base sm:text-lg font-bold text-[#64748B] mt-1">{line.vi}</p>
                )}
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[#F1F5F9]">
          <button
            type="button"
            onClick={() => setRpVisibleCount(1)}
            className="min-h-[44px] px-4 rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] font-display font-bold text-sm text-[#475569] cursor-pointer"
          >
            ↺ Từ câu đầu
          </button>
          <p className="hidden md:block text-xs font-bold text-[#94A3B8]">
            Phím tắt: Space / → hiện câu tiếp • ← lùi câu
          </p>
          <div className="flex items-center gap-2">
            {rpVisibleCount < rpDialogues.length ? (
              <>
                <button
                  type="button"
                  onClick={() => setRpVisibleCount(rpDialogues.length)}
                  className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#1CB0F6] font-display font-extrabold text-sm sm:text-base text-[#0284C7] cursor-pointer"
                >
                  Hiện tất cả ({rpDialogues.length} câu)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = rpVisibleCount;
                    setRpVisibleCount(nextIdx + 1);
                    const nextLine = rpDialogues[nextIdx];
                    if (nextLine) {
                      void audioManager.playClip(nextLine.audioUrl, { fallbackText: nextLine.en });
                    }
                  }}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] font-display font-extrabold text-base text-white cursor-pointer"
                >
                  Hiện câu tiếp →
                </button>
              </>
            ) : (
              <span className="px-4 py-2 rounded-2xl bg-[#ECFDDF] border border-[#86EFAC] font-display font-extrabold text-sm text-[#15803D]">
                ✓ Đã hiện đủ {rpDialogues.length} câu thoại
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
