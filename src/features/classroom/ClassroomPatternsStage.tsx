'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Languages } from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { Emphasis } from '@/features/patterns/StructureFormulaView';
import { cn } from '@/lib/cn';

type LessonFilter = 'all' | 1 | 2;

interface ClassroomPatternsStageProps {
  unit: UnitData;
  lessonFilter: LessonFilter;
  onChangeLessonFilter: (next: LessonFilter) => void;
  hasAuxStrip: boolean;
  keyboardDisabled: boolean;
}

export function ClassroomPatternsStage({
  unit,
  lessonFilter,
  onChangeLessonFilter,
  hasAuxStrip,
  keyboardDisabled,
}: ClassroomPatternsStageProps) {
  const findPatternIndex = useCallback(
    (lessonNum?: 1 | 2) => {
      if (!lessonNum) return 0;
      const idx = unit.patterns.findIndex((p) => p.lesson === lessonNum);
      return idx >= 0 ? idx : 0;
    },
    [unit.patterns]
  );

  const [patternIdx, setPatternIdx] = useState(() =>
    findPatternIndex(lessonFilter === 1 || lessonFilter === 2 ? lessonFilter : undefined)
  );
  const [slotIdx, setSlotIdx] = useState(0);
  const [hideAnswer, setHideAnswer] = useState(false);
  const [patternShowVi, setPatternShowVi] = useState(true);

  useEffect(() => {
    if (lessonFilter === 1 || lessonFilter === 2) {
      setPatternIdx(findPatternIndex(lessonFilter));
      setSlotIdx(0);
    }
  }, [lessonFilter, findPatternIndex]);

  const currentPattern = unit.patterns[patternIdx] ?? unit.patterns[0];
  const currentGuidedLesson = currentPattern ? unit.guided?.lessons[currentPattern.id] : undefined;
  const primarySlot = currentPattern?.slots[0];
  const currentOption = primarySlot?.options[slotIdx] ?? primarySlot?.options[0];
  const currentGuidedChoice = currentOption
    ? currentGuidedLesson?.choices[currentOption.id]
    : undefined;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';
      if (isTyping || keyboardDisabled) return;

      const optCount = primarySlot?.options.length ?? 0;
      const lower = e.key.toLowerCase();

      if (e.key === 'ArrowRight' && optCount > 0) {
        e.preventDefault();
        setSlotIdx((i) => (i + 1) % optCount);
      } else if (e.key === 'ArrowLeft' && optCount > 0) {
        e.preventDefault();
        setSlotIdx((i) => (i - 1 + optCount) % optCount);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setHideAnswer((v) => !v);
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < optCount) {
          setSlotIdx(idx);
          const opt = primarySlot?.options[idx];
          if (opt) {
            void audioManager.playClip(opt.audioUrl ?? opt.questionAudioUrl ?? '', {
              fallbackText: opt.answerEn ?? opt.questionEn ?? opt.en,
            });
          }
        }
      } else if (lower === 'a' && currentOption) {
        e.preventDefault();
        void audioManager.playClip(currentOption.audioUrl ?? currentOption.questionAudioUrl ?? '', {
          fallbackText: currentOption.answerEn ?? currentOption.questionEn ?? currentOption.en,
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardDisabled, primarySlot, currentOption]);

  if (!currentPattern || !currentOption) return null;

  const qText = currentOption.questionEn ?? currentPattern.questionTemplate;
  const aText = currentOption.answerEn ?? currentPattern.answerTemplate;
  const isSingleStatement = !aText || qText.trim() === aText.trim();

  return (
    <div className="max-w-6xl w-full mx-auto my-auto space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex bg-[#FFF7ED] p-1 rounded-2xl border-2 border-[#FED7AA]">
          {unit.patterns.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                audioManager.playSfx('pop');
                setPatternIdx(idx);
                setSlotIdx(0);
                onChangeLessonFilter(p.lesson === 1 || p.lesson === 2 ? p.lesson : 'all');
              }}
              className={cn(
                'min-h-[36px] px-4 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
                idx === patternIdx ? 'bg-[#FF8A3D] text-white shadow-xs' : 'text-[#9A3412]'
              )}
            >
              Lesson {p.lesson}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPatternShowVi((v) => !v)}
            className={cn(
              'min-h-[36px] px-3.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              patternShowVi
                ? 'bg-white border-[#58CC02] text-[#15803D]'
                : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B]'
            )}
          >
            <Languages className="w-4 h-4" /> {patternShowVi ? 'Hiện dịch Việt' : 'Ẩn dịch Việt'}
          </button>

          <button
            type="button"
            onClick={() => setHideAnswer((v) => !v)}
            className={cn(
              'min-h-[36px] px-3.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              hideAnswer
                ? 'bg-[#58CC02] border-[#46A302] text-white'
                : 'bg-white border-[#58CC02] text-[#15803D]'
            )}
          >
            {hideAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {hideAnswer ? 'Đang che đáp án (Space)' : 'Che câu trả lời'}
          </button>
        </div>
      </div>

      {primarySlot && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {primarySlot.options.map((opt, idx) => {
            const active = idx === slotIdx;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSlotIdx(idx);
                  audioManager.playSfx('pop');
                  void audioManager.playClip(opt.audioUrl ?? opt.questionAudioUrl ?? '', {
                    fallbackText: opt.answerEn ?? opt.questionEn ?? opt.en,
                  });
                }}
                className={cn(
                  'rounded-2xl border-2 border-b-4 p-1.5 sm:p-2 bg-white transition-all cursor-pointer flex flex-col items-center gap-1',
                  active
                    ? 'border-[#1CB0F6] bg-[#EFF6FF] ring-2 ring-[#1CB0F6]/30'
                    : 'border-[#E6ECF5] hover:border-[#94A3B8]'
                )}
              >
                {opt.imageUrl && (
                  <div
                    className={cn(
                      'relative w-full rounded-xl overflow-hidden bg-[#F8FAFC]',
                      hasAuxStrip ? 'h-20 sm:h-24' : 'aspect-[4/3] max-h-28 sm:max-h-32'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getMediaUrl(opt.imageUrl)}
                      alt={opt.en}
                      className="w-full h-full object-contain p-1"
                    />
                    <span
                      className={cn(
                        'absolute top-1 left-1 w-6 h-6 rounded-full font-display font-extrabold text-xs flex items-center justify-center',
                        active
                          ? 'bg-[#1CB0F6] text-white'
                          : 'bg-white/95 text-[#475569] border border-[#E6ECF5]'
                      )}
                    >
                      {idx + 1}
                    </span>
                  </div>
                )}
                <span className="font-display font-extrabold text-xs sm:text-sm text-[#1E293B] line-clamp-1">
                  {opt.en}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-4 sm:p-6 space-y-3">
        {!isSingleStatement && (
          <div className="rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase text-[#0284C7]">
                ❓ CÂU HỎI (QUESTION)
              </span>
              <p
                className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#0369A1] leading-tight"
                lang="en-GB"
              >
                <Emphasis text={qText} phrase={currentGuidedChoice?.questionHighlight} />
              </p>
              {patternShowVi && currentGuidedChoice?.questionVi && (
                <p className="text-base sm:text-lg font-bold text-[#64748B]">
                  {currentGuidedChoice.questionVi}
                </p>
              )}
            </div>
            <AudioPlayButton
              audioUrl={currentOption.questionAudioUrl ?? ''}
              fallbackText={qText}
              size="md"
              showSlow={false}
              label="Nghe câu hỏi"
            />
          </div>
        )}

        <div className="rounded-2xl bg-[#F7FEE7] border-2 border-[#BBF7D0] p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 flex-1">
            <span className="text-xs font-extrabold uppercase text-[#15803D]">
              {isSingleStatement ? '💬 MẪU CÂU (SENTENCE)' : '💬 CÂU TRẢ LỜI (ANSWER)'}
            </span>
            {hideAnswer ? (
              <button
                type="button"
                onClick={() => setHideAnswer(false)}
                className="block text-left font-display font-extrabold text-xl sm:text-2xl text-[#15803D]/70 hover:text-[#15803D] cursor-pointer py-1"
              >
                👀 Bấm vào đây hoặc Space để mở {isSingleStatement ? 'mẫu câu' : 'câu trả lời'}...
              </button>
            ) : (
              <>
                <p
                  className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#166534] leading-tight"
                  lang="en-GB"
                >
                  <Emphasis
                    text={aText || qText}
                    phrase={currentGuidedChoice?.answerHighlight ?? currentGuidedChoice?.questionHighlight}
                  />
                </p>
                {patternShowVi && (currentGuidedChoice?.answerVi || currentOption.vi) && (
                  <p className="text-base sm:text-lg font-bold text-[#64748B]">
                    {currentGuidedChoice?.answerVi ?? currentOption.vi}
                  </p>
                )}
              </>
            )}
          </div>
          <AudioPlayButton
            audioUrl={currentOption.audioUrl ?? (isSingleStatement ? currentOption.questionAudioUrl ?? '' : '')}
            fallbackText={aText || qText}
            size="md"
            showSlow={true}
            label={isSingleStatement ? 'Nghe mẫu câu' : 'Nghe đáp án'}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FEFCE8] border-2 border-[#FEF08A] px-4 py-2.5 text-sm sm:text-base font-bold text-[#854D0E]">
          <span>
            💡 <strong>Ghi nhớ:</strong> {currentGuidedLesson?.tip ?? currentPattern.grammarTipVi}
          </span>
          <span className="hidden lg:inline text-xs font-bold text-[#A16207]">
            Phím tắt: 1–4 hoặc ←/→ đổi tranh • Space che/mở đáp án • A nghe
          </span>
        </div>
      </div>
    </div>
  );
}
