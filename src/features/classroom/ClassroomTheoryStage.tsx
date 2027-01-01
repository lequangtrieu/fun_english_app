'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, Eye, EyeOff, Languages, ListChecks, Minus, Plus, Volume2 } from 'lucide-react';
import type { GuidedVerb, UnitData } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import {
  Emphasis,
  StructureFormula,
  StructureTip,
  type FormulaTextSize,
} from '@/features/patterns/StructureFormulaView';
import { cn } from '@/lib/cn';

type LessonFilter = 'all' | 1 | 2;
type BoardScale = 0 | 1 | 2; // 0: Vừa, 1: Lớn, 2: Rất lớn

const SCALE_META: Record<
  BoardScale,
  {
    label: string;
    formulaSize: FormulaTextSize;
    titleClass: string;
    exampleEnClass: string;
    exampleViClass: string;
    tipClass: string;
    vocabEnClass: string;
    vocabViClass: string;
  }
> = {
  0: {
    label: 'Cỡ vừa',
    formulaSize: 'md',
    titleClass: 'text-xl sm:text-2xl',
    exampleEnClass: 'text-xl sm:text-2xl',
    exampleViClass: 'text-base sm:text-lg',
    tipClass: 'text-base sm:text-lg',
    vocabEnClass: 'text-lg sm:text-xl',
    vocabViClass: 'text-base sm:text-lg',
  },
  1: {
    label: 'Cỡ lớn',
    formulaSize: 'lg',
    titleClass: 'text-2xl sm:text-3xl',
    exampleEnClass: 'text-2xl sm:text-3xl',
    exampleViClass: 'text-lg sm:text-xl',
    tipClass: 'text-lg sm:text-xl',
    vocabEnClass: 'text-xl sm:text-2xl',
    vocabViClass: 'text-lg sm:text-xl',
  },
  2: {
    label: 'Rất lớn',
    formulaSize: 'xl',
    titleClass: 'text-3xl sm:text-4xl',
    exampleEnClass: 'text-3xl sm:text-4xl',
    exampleViClass: 'text-xl sm:text-2xl',
    tipClass: 'text-xl sm:text-2xl',
    vocabEnClass: 'text-2xl sm:text-3xl',
    vocabViClass: 'text-xl sm:text-2xl',
  },
};

interface ClassroomTheoryStageProps {
  unit: UnitData;
  lessonFilter: LessonFilter;
  onChangeLessonFilter: (next: LessonFilter) => void;
}

export function ClassroomTheoryStage({
  unit,
  lessonFilter,
  onChangeLessonFilter,
}: ClassroomTheoryStageProps) {
  const [scale, setScale] = useState<BoardScale>(1);
  const [showVi, setShowVi] = useState(true);
  const [showVocabTable, setShowVocabTable] = useState(false);
  const [expandedExamples, setExpandedExamples] = useState<Record<string, boolean>>({});

  const sz = SCALE_META[scale];

  const visiblePatterns = useMemo(() => {
    if (lessonFilter === 'all') return unit.patterns;
    const filtered = unit.patterns.filter((p) => p.lesson === lessonFilter);
    return filtered.length > 0 ? filtered : unit.patterns;
  }, [unit.patterns, lessonFilter]);

  const visibleVocab = useMemo(() => {
    if (lessonFilter === 'all') return unit.vocab;
    const filtered = unit.vocab.filter((v) => v.lesson === lessonFilter);
    return filtered.length > 0 ? filtered : unit.vocab;
  }, [unit.vocab, lessonFilter]);

  return (
    <div className="max-w-6xl w-full mx-auto space-y-4">
      {/* Thanh điều khiển Bảng ghi vở */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Lọc Lesson 1 / Lesson 2 / Cả Unit */}
          <div className="inline-flex rounded-xl bg-white p-0.5 border-2 border-[#E6ECF5]">
            {(
              [
                { id: 1 as const, label: 'Lesson 1' },
                { id: 2 as const, label: 'Lesson 2' },
                { id: 'all' as const, label: 'Cả Unit' },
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
                  'min-h-[36px] px-3 rounded-lg font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-colors',
                  lessonFilter === opt.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Ẩn/Hiện nghĩa Việt */}
          <button
            type="button"
            onClick={() => setShowVi((v) => !v)}
            className={cn(
              'min-h-[38px] px-3.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              showVi
                ? 'bg-white border-[#58CC02] text-[#15803D]'
                : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B]'
            )}
          >
            {showVi ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <Languages className="w-4 h-4" /> {showVi ? 'Hiện nghĩa Việt' : 'Ẩn nghĩa Việt'}
          </button>

          {/* Hiện/Ẩn Bảng Từ vựng kèm theo */}
          <button
            type="button"
            onClick={() => setShowVocabTable((v) => !v)}
            className={cn(
              'min-h-[38px] px-3.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
              showVocabTable
                ? 'bg-[#EFF6FF] border-[#1CB0F6] text-[#0369A1]'
                : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#1CB0F6]'
            )}
          >
            <ListChecks className="w-4 h-4" />
            {showVocabTable ? 'Ẩn bảng Từ vựng' : `Kèm Từ vựng (${visibleVocab.length})`}
          </button>
        </div>

        {/* Tăng/Giảm cỡ chữ A- / A+ */}
        <div className="inline-flex items-center gap-1 rounded-xl bg-white p-1 border-2 border-[#E6ECF5]">
          <button
            type="button"
            disabled={scale === 0}
            onClick={() => setScale((s) => Math.max(0, s - 1) as BoardScale)}
            aria-label="Giảm cỡ chữ"
            className="w-8 h-8 rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#334155] cursor-pointer disabled:opacity-35"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="px-2 font-display font-extrabold text-xs sm:text-sm text-[#475569] min-w-[68px] text-center">
            {sz.label}
          </span>
          <button
            type="button"
            disabled={scale === 2}
            onClick={() => setScale((s) => Math.min(2, s + 1) as BoardScale)}
            aria-label="Tăng cỡ chữ"
            className="w-8 h-8 rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#334155] cursor-pointer disabled:opacity-35"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bảng Từ vựng gọn (tùy chọn bật cho HS chép vở) */}
      {showVocabTable && (
        <section className="rounded-3xl bg-white border-4 border-[#BAE6FD] shadow-sm p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className={cn('font-display font-extrabold text-[#0369A1] flex items-center gap-2', sz.titleClass)}>
              <BookOpen className="w-6 h-6 shrink-0" />
              I. Từ vựng trọng tâm {lessonFilter === 'all' ? `(Unit ${unit.number})` : `(Lesson ${lessonFilter})`}
            </h2>
            <span className="text-xs font-bold text-[#64748B]">Chạm vào từ để nghe giọng SGK</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {visibleVocab.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => void audioManager.playClip(v.audioUrl, { fallbackText: v.word })}
                className="rounded-2xl bg-[#F8FAFC] hover:bg-[#EFF6FF] border-2 border-[#E2E8F0] hover:border-[#1CB0F6] px-4 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-display font-extrabold text-sm text-[#94A3B8]">
                      {idx + 1}.
                    </span>
                    <span className={cn('font-display font-extrabold text-[#0F172A]', sz.vocabEnClass)} lang="en-GB">
                      {v.word}
                    </span>
                    {v.partOfSpeech && (
                      <span className="text-xs sm:text-sm font-bold text-[#64748B]">
                        ({v.partOfSpeech})
                      </span>
                    )}
                    {v.ipa && (
                      <span className="text-sm sm:text-base font-semibold text-[#0284C7]">
                        {v.ipa}
                      </span>
                    )}
                  </div>
                  {showVi && (
                    <p className={cn('font-bold text-[#15803D] mt-0.5', sz.vocabViClass)}>
                      → {v.meaningVi}
                    </p>
                  )}
                </div>
                <Volume2 className="w-5 h-5 text-[#1CB0F6] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Bảng Lý thuyết Cấu trúc cho từng Lesson */}
      <div className="space-y-4">
        {visiblePatterns.map((pattern) => {
          const guidedLesson = unit.guided?.lessons[pattern.id];
          const options = pattern.slots[0]?.options ?? [];
          const isExpanded = Boolean(expandedExamples[pattern.id]);
          const shownOptions = isExpanded ? options : options.slice(0, 2);

          // Gom bảng động từ V1 -> V2 duy nhất của Lesson này (nếu có)
          const verbsMap = new Map<string, GuidedVerb>();
          if (guidedLesson) {
            for (const opt of options) {
              const v = guidedLesson.choices[opt.id]?.verb;
              if (v && !verbsMap.has(`${v.base}->${v.past}`)) {
                verbsMap.set(`${v.base}->${v.past}`, v);
              }
            }
          }
          const lessonVerbs = Array.from(verbsMap.values());

          return (
            <section
              key={pattern.id}
              className="rounded-3xl bg-white border-4 border-[#DDD6FE] shadow-md p-5 sm:p-7 space-y-5"
            >
              {/* Tiêu đề Lesson & Mục đích giao tiếp */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#F1F5F9] pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3.5 py-1 rounded-full bg-[#7C3AED] text-white font-display font-extrabold text-sm sm:text-base">
                    LESSON {pattern.lesson}
                  </span>
                  <h2 className={cn('font-display font-extrabold text-[#1E293B]', sz.titleClass)}>
                    {guidedLesson?.title ?? `Mẫu câu trọng tâm Lesson ${pattern.lesson}`}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F5F3FF] text-[#6D28D9] font-display font-bold text-xs sm:text-sm">
                  ✍️ Bảng ghi vở
                </span>
              </div>

              {/* Khối 1: Công thức Hỏi - Đáp cỡ lớn */}
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#FDE68A] p-4 sm:p-5 space-y-3">
                <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#B45309]">
                  1. Công thức cấu trúc câu (Structure)
                </p>
                <div className="space-y-2.5">
                  <div className="rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] px-4 py-2.5 flex items-start gap-2.5">
                    <span className="font-display font-extrabold text-sm sm:text-base text-[#0284C7] shrink-0 pt-1">
                      Hỏi:
                    </span>
                    <StructureFormula
                      text={guidedLesson?.question ?? pattern.questionTemplate}
                      role="question"
                      size={sz.formulaSize}
                    />
                  </div>

                  <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] px-4 py-2.5 flex items-start gap-2.5">
                    <span className="font-display font-extrabold text-sm sm:text-base text-[#C2410C] shrink-0 pt-1">
                      Đáp:
                    </span>
                    <StructureFormula
                      text={guidedLesson?.answer ?? pattern.answerTemplate}
                      role="answer"
                      size={sz.formulaSize}
                    />
                  </div>
                </div>
              </div>

              {/* Khối 2: Ví dụ mẫu chuẩn SGK có loa nghe & gạch chân */}
              {shownOptions.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0284C7]">
                      2. Ví dụ chuẩn SGK (Examples — chạm để nghe giọng mẫu)
                    </p>
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExamples((prev) => ({
                            ...prev,
                            [pattern.id]: !prev[pattern.id],
                          }))
                        }
                        className="text-xs sm:text-sm font-extrabold text-[#7C3AED] hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Thu gọn 2 ví dụ' : `Xem đủ ${options.length} ví dụ`}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {shownOptions.map((opt, idx) => {
                      const choice = guidedLesson?.choices[opt.id];
                      const qText = opt.questionEn ?? pattern.questionTemplate;
                      const aText = opt.answerEn ?? pattern.answerTemplate;
                      return (
                        <div
                          key={opt.id}
                          className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3.5 sm:p-4 space-y-2"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                opt.questionAudioUrl &&
                                void audioManager.playClip(opt.questionAudioUrl, {
                                  fallbackText: qText,
                                })
                              }
                              className="text-left flex items-start gap-2 cursor-pointer group flex-1"
                            >
                              <span className="font-display font-extrabold text-sm sm:text-base px-2 py-0.5 rounded-lg bg-[#E0F2FE] text-[#0369A1] shrink-0 mt-0.5">
                                A{idx + 1}
                              </span>
                              <div>
                                <p
                                  className={cn(
                                    'font-display font-extrabold text-[#0369A1] group-hover:underline leading-snug',
                                    sz.exampleEnClass
                                  )}
                                  lang="en-GB"
                                >
                                  <Emphasis text={qText} phrase={choice?.questionHighlight} />
                                </p>
                                {showVi && choice?.questionVi && (
                                  <p className={cn('font-semibold text-[#64748B]', sz.exampleViClass)}>
                                    ({choice.questionVi})
                                  </p>
                                )}
                              </div>
                            </button>
                            {opt.questionAudioUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  void audioManager.playClip(opt.questionAudioUrl!, {
                                    fallbackText: qText,
                                  })
                                }
                                aria-label="Nghe câu hỏi ví dụ"
                                className="w-10 h-10 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0284C7] flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <Volume2 className="w-5 h-5" />
                              </button>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                opt.audioUrl &&
                                void audioManager.playClip(opt.audioUrl, { fallbackText: aText })
                              }
                              className="text-left flex items-start gap-2 cursor-pointer group flex-1"
                            >
                              <span className="font-display font-extrabold text-sm sm:text-base px-2 py-0.5 rounded-lg bg-[#DCFCE7] text-[#15803D] shrink-0 mt-0.5">
                                B{idx + 1}
                              </span>
                              <div>
                                <p
                                  className={cn(
                                    'font-display font-extrabold text-[#166534] group-hover:underline leading-snug',
                                    sz.exampleEnClass
                                  )}
                                  lang="en-GB"
                                >
                                  <Emphasis text={aText} phrase={choice?.answerHighlight} />
                                </p>
                                {showVi && (choice?.answerVi || opt.vi) && (
                                  <p className={cn('font-semibold text-[#64748B]', sz.exampleViClass)}>
                                    ({choice?.answerVi ?? opt.vi})
                                  </p>
                                )}
                              </div>
                            </button>
                            {opt.audioUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  void audioManager.playClip(opt.audioUrl!, { fallbackText: aText })
                                }
                                aria-label="Nghe câu trả lời ví dụ"
                                className="w-10 h-10 rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <Volume2 className="w-5 h-5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Khối 3: Lưu ý ngữ pháp & Động từ V1 -> V2 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div
                  className={cn(
                    'rounded-2xl bg-[#FEFCE8] border-2 border-[#FEF08A] px-4 py-3',
                    lessonVerbs.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                  )}
                >
                  <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#A16207]">
                    💡 Lưu ý cần nhớ (Note)
                  </p>
                  <StructureTip
                    text={guidedLesson?.tip ?? pattern.grammarTipVi}
                    className={cn('font-semibold text-[#713F12]', sz.tipClass)}
                  />
                </div>

                {lessonVerbs.length > 0 && (
                  <div className="lg:col-span-5 rounded-2xl bg-[#F0FDFA] border-2 border-[#99F6E4] px-4 py-3 space-y-2">
                    <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0F766E]">
                      🔄 Động từ Quá khứ trong bài (V1 → V2)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {lessonVerbs.map((v) => (
                        <div
                          key={`${v.base}->${v.past}`}
                          className="rounded-xl bg-white border border-[#5EEAD4] px-3 py-1.5 text-sm sm:text-base font-bold text-[#115E59]"
                        >
                          <span lang="en-GB">{v.base}</span>{' '}
                          <span className="text-[#0D9488]">→</span>{' '}
                          <strong lang="en-GB" className="text-[#0F766E]">
                            {v.past}
                          </strong>
                          {showVi && (
                            <span className="text-xs sm:text-sm text-[#64748B] font-semibold">
                              {' '}
                              ({v.meaning})
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
