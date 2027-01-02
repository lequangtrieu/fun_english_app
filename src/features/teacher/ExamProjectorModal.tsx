'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  Headphones,
  PenTool,
  Timer,
  Users,
  X,
} from 'lucide-react';
import type { ExerciseItem, MockExamData, SemesterId } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { audioManager } from '@/lib/audio/AudioManager';
import {
  ClassroomExerciseCard,
  getExerciseAudioUrl,
} from '@/features/classroom/ClassroomQuizStage';
import { ClassroomTimerBar } from '@/features/classroom/ClassroomTimerBar';
import { RandomNamePicker } from '@/features/teacher/RandomNamePicker';
import { lockPageScroll } from '@/lib/ui/scrollLock';
import { cn } from '@/lib/cn';

type SkillFilter = 'all' | 'listening' | 'reading' | 'writing';

interface FlatExamItem {
  sectionId: 'listening' | 'reading' | 'writing';
  sectionTitle: string;
  taskInstructionEn: string;
  taskInstructionVi: string;
  question: ExerciseItem;
}

export function ExamProjectorModal({
  exams,
  defaultSemester,
  onClose,
}: {
  exams: MockExamData[];
  defaultSemester: SemesterId;
  onClose: () => void;
}) {
  const initialExam =
    exams.find((e) => e.semester === defaultSemester) ?? exams[0];

  const [selectedExamId, setSelectedExamId] = useState<string>(initialExam?.id ?? '');
  const [skillFilter, setSkillFilter] = useState<SkillFilter>('all');
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showNamePicker, setShowNamePicker] = useState(false);

  const activeExam = exams.find((e) => e.id === selectedExamId) ?? exams[0];

  const allItems = useMemo<FlatExamItem[]>(() => {
    if (!activeExam) return [];
    const list: FlatExamItem[] = [];
    for (const sec of activeExam.sections) {
      for (const task of sec.tasks) {
        for (const q of task.questions) {
          list.push({
            sectionId: sec.id,
            sectionTitle: sec.title,
            taskInstructionEn: task.instructionEn,
            taskInstructionVi: task.instructionVi,
            question: q,
          });
        }
      }
    }
    return list;
  }, [activeExam]);

  const items = useMemo(() => {
    if (skillFilter === 'all') return allItems;
    return allItems.filter((item) => item.sectionId === skillFilter);
  }, [allItems, skillFilter]);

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

  useEffect(() => {
    const unlock = lockPageScroll();
    return () => {
      unlock();
      audioManager.stop();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (showNamePicker) {
          setShowNamePicker(false);
        } else {
          onClose();
        }
        return;
      }

      if (showNamePicker) return;

      if (e.key.toLowerCase() === 'r' && FEATURE_FLAGS.teacher.randomNamePicker) {
        e.preventDefault();
        setShowNamePicker(true);
        return;
      }
      if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        setShowTimer((v) => !v);
        return;
      }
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
        const audioUrl = getExerciseAudioUrl(current.question);
        if (audioUrl) {
          e.preventDefault();
          void audioManager.playClip(audioUrl);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNamePicker, onClose, goNext, goPrev, toggleReveal, current]);

  if (!activeExam) return null;

  const listenCount = allItems.filter((i) => i.sectionId === 'listening').length;
  const readCount = allItems.filter((i) => i.sectionId === 'reading').length;
  const writeCount = allItems.filter((i) => i.sectionId === 'writing').length;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#F8FAFC] flex flex-col select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Chiếu chữa Đề thi thử TT27"
    >
      {/* Top Bar */}
      <header className="shrink-0 bg-white border-b-2 border-[#E6ECF5] px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#0EA5E9] text-white flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-4 h-4" />
          </span>
          <span className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] truncate">
            Chữa Đề thi thử TT27
          </span>
        </div>

        {/* Bộ chọn nhanh các đề theo đúng số thứ tự trong từng Học kỳ */}
        <div className="flex flex-wrap items-center gap-1 bg-[#F1F5F9] p-1 rounded-2xl border border-[#E2E8F0]">
          {(() => {
            const semCounter: Record<SemesterId, number> = { hk1: 0, hk2: 0 };
            return exams.map((ex) => {
              semCounter[ex.semester] += 1;
              const numInSemester = semCounter[ex.semester];
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    audioManager.stop();
                    audioManager.playSfx('pop');
                    setSelectedExamId(ex.id);
                    setSkillFilter('all');
                    setIdx(0);
                    setRevealed(false);
                  }}
                  className={cn(
                    'min-h-[34px] px-2.5 sm:px-3 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors',
                    ex.id === activeExam.id
                      ? ex.semester === 'hk1'
                        ? 'bg-[#1CB0F6] text-white shadow-xs'
                        : 'bg-[#FF8A3D] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#1E293B]'
                  )}
                >
                  {ex.semester === 'hk1' ? 'HK1' : 'HK2'} • Đề {numInSemester}
                </button>
              );
            });
          })()}
        </div>

        {/* Công cụ nhanh + Thoát */}
        <div className="flex items-center gap-1.5">
          {FEATURE_FLAGS.teacher.randomNamePicker && (
            <button
              type="button"
              onClick={() => setShowNamePicker((v) => !v)}
              className={cn(
                'min-h-[36px] px-2.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer',
                showNamePicker
                  ? 'bg-[#EDE9FE] border-[#7C3AED] text-[#5B21B6]'
                  : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#7C3AED]'
              )}
            >
              <Users className="w-4 h-4" />
              <span className="hidden lg:inline">Gọi tên (R)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowTimer((v) => !v)}
            className={cn(
              'min-h-[36px] px-2.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer',
              showTimer
                ? 'bg-[#EFF6FF] border-[#1CB0F6] text-[#0369A1]'
                : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#1CB0F6]'
            )}
          >
            <Timer className="w-4 h-4" />
            <span className="hidden lg:inline">Bấm giờ</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 rounded-xl bg-[#FFF1F2] border-2 border-[#FECDD3] text-[#BE123C] font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer hover:bg-[#FFE4E6]"
          >
            <X className="w-4 h-4" /> Đóng
          </button>
        </div>
      </header>

      {showTimer && (
        <div className="shrink-0 bg-[#EFF6FF]/90 border-b border-[#BFDBFE] px-4 py-1.5 flex justify-center">
          <ClassroomTimerBar />
        </div>
      )}

      {/* Main Projector Stage */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 flex flex-col">
        <div className="max-w-6xl w-full mx-auto my-auto space-y-3.5">
          {/* Tiêu đề đề + Lọc kỹ năng + Nút Chốt đáp án */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BAE6FD] font-display font-extrabold text-xs sm:text-sm text-[#0369A1]">
                {activeExam.title}
              </span>
              <div className="inline-flex rounded-xl bg-white p-0.5 border-2 border-[#E6ECF5]">
                {(
                  [
                    { id: 'all' as const, label: `Tất cả (${allItems.length})`, icon: null },
                    { id: 'listening' as const, label: `Nghe (${listenCount})`, icon: Headphones },
                    { id: 'reading' as const, label: `Đọc (${readCount})`, icon: BookOpen },
                    { id: 'writing' as const, label: `Viết (${writeCount})`, icon: PenTool },
                  ]
                ).map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        audioManager.stop();
                        setSkillFilter(opt.id);
                        setIdx(0);
                        setRevealed(false);
                      }}
                      className={cn(
                        'min-h-[34px] px-2.5 sm:px-3 rounded-lg font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition-colors',
                        skillFilter === opt.id
                          ? 'bg-[#0EA5E9] text-white'
                          : 'text-[#64748B] hover:text-[#1E293B]'
                      )}
                    >
                      {Icon && <Icon className="w-3.5 h-3.5" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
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

          {current && (
            <>
              {/* Nhãn phần thi & hướng dẫn Task */}
              <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#1E3A8A]">
                <span>
                  📌 <strong>{current.sectionTitle}</strong> — {current.taskInstructionEn}
                </span>
                <span className="text-[#475569]">{current.taskInstructionVi}</span>
              </div>

              <ClassroomExerciseCard item={current.question} revealed={revealed} />
            </>
          )}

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
      </main>

      {/* Modal Quay gọi tên học sinh ngay trong lúc chữa đề */}
      {showNamePicker && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Quay gọi tên học sinh"
        >
          <div className="w-full max-w-3xl bg-[#FFFDF7] rounded-3xl border-2 border-[#CBD5E1] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 bg-[#1E1B4B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#93C5FD]" />
                <span className="font-display font-extrabold text-lg">Quay gọi tên Học sinh</span>
              </div>
              <button
                type="button"
                onClick={() => setShowNamePicker(false)}
                aria-label="Đóng cửa sổ gọi tên"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <RandomNamePicker />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
