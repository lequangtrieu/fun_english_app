'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Grid,
  Headphones,
  PenTool,
  Send,
  X,
} from 'lucide-react';
import type { ExerciseItem, GradeId, MockExamData } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import {
  countAnsweredUnits,
  gradeMockExam,
  isQuestionAnswered,
  type ExamAnswersMap,
  type ExamGradingResult,
} from '@/lib/scoring/examGrading';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ExamAudioPlayer } from './ExamAudioPlayer';
import { ExamResultView } from './ExamResultView';
import { cn } from '@/lib/cn';

interface ExamRunnerProps {
  grade: GradeId;
  exam: MockExamData;
  unitTitles: Record<string, { number: number; titleEn: string; icon: string }>;
}

interface FlatExamQuestion {
  index: number;
  sectionId: 'listening' | 'reading' | 'writing';
  sectionTitle: string;
  taskInstructionEn: string;
  taskInstructionVi: string;
  question: ExerciseItem;
}

export function ExamRunner({ grade, exam, unitTitles }: ExamRunnerProps) {
  const router = useRouter();
  const { recordExamAttempt, recordMistake } = useProgressStore();

  const flatQuestions = useMemo<FlatExamQuestion[]>(() => {
    const arr: FlatExamQuestion[] = [];
    for (const sec of exam.sections) {
      for (const task of sec.tasks) {
        for (const q of task.questions) {
          arr.push({
            index: arr.length,
            sectionId: sec.id,
            sectionTitle: sec.title,
            taskInstructionEn: task.instructionEn,
            taskInstructionVi: task.instructionVi,
            question: q,
          });
        }
      }
    }
    return arr;
  }, [exam]);

  const draftKey = `funenglish_exam_draft_${exam.id}`;

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<ExamAnswersMap>({});
  const [audioPlays, setAudioPlays] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMinutes * 60);
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const [showTimer, setShowTimer] = useState(true);
  const [showPalette, setShowPalette] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [result, setResult] = useState<ExamGradingResult | null>(null);
  const [durationUsed, setDurationUsed] = useState(0);
  const [pendingDraft, setPendingDraft] = useState<{
    answers: ExamAnswersMap;
    audioPlays: Record<string, number>;
    secondsLeft: number;
    currentIdx: number;
    answeredCount: number;
    droppedCount: number;
  } | null>(null);

  // Check for saved draft on mount (valid within 24 hours; drops stale question IDs cleanly)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        answers?: ExamAnswersMap;
        audioPlays?: Record<string, number>;
        secondsLeft?: number;
        currentIdx?: number;
        savedAt?: number;
      };
      if (!parsed || !parsed.answers || !parsed.savedAt) return;
      if (Date.now() - parsed.savedAt > 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(draftKey);
        return;
      }
      const validIds = new Set(flatQuestions.map((f) => f.question.id));
      const filteredAnswers: ExamAnswersMap = {};
      let droppedCount = 0;
      for (const [k, v] of Object.entries(parsed.answers)) {
        if (validIds.has(k)) {
          filteredAnswers[k] = v;
        } else {
          droppedCount++;
        }
      }
      const stats = countAnsweredUnits(exam, filteredAnswers);
      if (stats.answered > 0) {
        setPendingDraft({
          answers: filteredAnswers,
          audioPlays: parsed.audioPlays ?? {},
          secondsLeft: Math.max(30, Math.min(exam.durationMinutes * 60, parsed.secondsLeft ?? exam.durationMinutes * 60)),
          currentIdx: Math.max(0, Math.min(flatQuestions.length - 1, parsed.currentIdx ?? 0)),
          answeredCount: stats.answered,
          droppedCount,
        });
      } else if (droppedCount > 0) {
        window.localStorage.removeItem(draftKey);
      }
    } catch {
      // Ignore corrupt draft
    }
  }, [draftKey, exam, flatQuestions]);

  // Auto-save draft whenever answers, audio plays, or current question changes (avoids 1s I/O thrash)
  useEffect(() => {
    if (typeof window === 'undefined' || result || pendingDraft) return;
    const stats = countAnsweredUnits(exam, answers);
    if (stats.answered === 0) return;
    try {
      window.localStorage.setItem(
        draftKey,
        JSON.stringify({
          answers,
          audioPlays,
          secondsLeft: secondsLeftRef.current,
          currentIdx,
          savedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [answers, audioPlays, currentIdx, draftKey, exam, pendingDraft, result]);

  // Stop any active audio when switching question or unmounting (e.g. browser Back)
  useEffect(() => {
    audioManager.stop();
  }, [currentIdx]);

  useEffect(() => {
    return () => {
      audioManager.stop();
    };
  }, []);

  // Countdown timer (paused while viewing resume-draft banner or after submit)
  useEffect(() => {
    if (result || pendingDraft) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pendingDraft, result]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (secondsLeft === 0 && !result) {
      handleSubmitExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const { answered, total } = useMemo(
    () => countAnsweredUnits(exam, answers),
    [exam, answers]
  );

  const clearSavedDraft = () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
    }
  };

  const handleSubmitExam = () => {
    audioManager.stop();
    clearSavedDraft();
    const used = Math.max(1, exam.durationMinutes * 60 - secondsLeft);
    const graded = gradeMockExam(exam, answers);
    setDurationUsed(used);
    setResult(graded);
    setShowSubmitConfirm(false);

    recordExamAttempt({
      grade,
      examId: exam.id,
      score: graded.totalScore,
      durationSeconds: used,
      scoreBySkill: graded.scoreBySkill,
      weakUnits: graded.weakUnits.map((w) => w.unitRef),
    });

    // Save missed unit-linked questions to Mistakes Notebook
    for (const w of graded.wrongQuestionRefs) {
      recordMistake(w.questionId, w.unitRef, grade);
    }

    if (graded.totalScore >= 7) {
      audioManager.playSfx('celebrate');
      void confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
    } else {
      audioManager.playSfx('pop');
    }

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRetake = () => {
    clearSavedDraft();
    setPendingDraft(null);
    setAnswers({});
    setAudioPlays({});
    setCurrentIdx(0);
    setSecondsLeft(exam.durationMinutes * 60);
    setResult(null);
    setDurationUsed(0);
  };

  if (result) {
    return (
      <ExamResultView
        grade={grade}
        exam={exam}
        result={result}
        durationSeconds={durationUsed}
        unitTitles={unitTitles}
        onRetake={handleRetake}
      />
    );
  }

  const current = flatQuestions[currentIdx];
  const q = current.question;
  const rawAns = answers[q.id];

  const setAnswerFor = (qid: string, value: unknown) => {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  };

  const jumpToSection = (secId: 'listening' | 'reading' | 'writing') => {
    const first = flatQuestions.findIndex((f) => f.sectionId === secId);
    if (first >= 0) {
      audioManager.playSfx('pop');
      setCurrentIdx(first);
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-4 pb-28">
      {/* Resume Saved Draft Banner (D3) */}
      {pendingDraft && (
        <SurfaceCard className="border-[#1CB0F6] bg-[#EFF6FF] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display font-extrabold text-base text-[#0369A1]">
              📝 Bé có bài thi đang làm dở ({pendingDraft.answeredCount}/{total} ý)!
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#475569]">
              {pendingDraft.droppedCount > 0
                ? `Đề vừa cập nhật ${pendingDraft.droppedCount} câu mới — các câu khác bé đã làm vẫn được giữ nguyên, nhớ làm thêm câu mới nhé!`
                : 'Hệ thống đã tự động giữ lại bài làm của bé. Con muốn làm tiếp hay làm mới từ đầu?'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <KidButton
              variant="primary"
              size="sm"
              onClick={() => {
                setAnswers(pendingDraft.answers);
                setAudioPlays(pendingDraft.audioPlays);
                setSecondsLeft(pendingDraft.secondsLeft);
                setCurrentIdx(pendingDraft.currentIdx);
                setPendingDraft(null);
              }}
            >
              Tiếp tục làm bài
            </KidButton>
            <KidButton
              variant="secondary"
              size="sm"
              onClick={() => {
                clearSavedDraft();
                setPendingDraft(null);
              }}
            >
              Làm lại từ đầu
            </KidButton>
          </div>
        </SurfaceCard>
      )}

      {/* Compact Sticky Exam Top Bar */}
      <div className="sticky top-[68px] sm:top-[76px] z-30 rounded-2xl bg-white/95 backdrop-blur border-2 border-[#E6ECF5] shadow-xs px-3 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowExitConfirm(true)}
          className="w-10 h-10 rounded-xl border-2 border-[#E6ECF5] hover:border-[#FF5C6C] text-[#64748B] hover:text-[#FF5C6C] flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Thoát phòng thi"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Hideable Timer */}
        <button
          type="button"
          onClick={() => setShowTimer((v) => !v)}
          title="Chạm để ẩn/hiện đồng hồ"
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 font-display font-extrabold text-sm cursor-pointer',
            secondsLeft <= 300
              ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
              : 'bg-[#F8FAFC] border-[#E6ECF5] text-[#1E293B]'
          )}
        >
          <Clock className="w-4 h-4 shrink-0" />
          <span>{showTimer ? `${mm}:${ss}` : 'Ẩn giờ'}</span>
          {showTimer ? (
            <EyeOff className="w-3.5 h-3.5 text-[#94A3B8]" />
          ) : (
            <Eye className="w-3.5 h-3.5 text-[#94A3B8]" />
          )}
        </button>

        {/* Question Palette Trigger */}
        <button
          type="button"
          onClick={() => setShowPalette(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFF6FF] border-2 border-[#BFDBFE] font-display font-extrabold text-sm text-[#1D4ED8] cursor-pointer"
        >
          <Grid className="w-4 h-4" />
          <span>
            {answered}/{total}
          </span>
        </button>

        {/* Submit Exam Button */}
        <KidButton
          variant="success"
          size="sm"
          className="min-h-[40px] px-3.5 text-sm shrink-0"
          onClick={() => setShowSubmitConfirm(true)}
        >
          <Send className="w-4 h-4" /> Nộp bài
        </KidButton>
      </div>

      {/* 3-Skill Section Switcher (points read dynamically from exam.sections) */}
      <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]">
        {(
          [
            { id: 'listening', name: 'Nghe', icon: Headphones, activeBg: 'bg-[#1CB0F6]' },
            { id: 'reading', name: 'Đọc', icon: BookOpen, activeBg: 'bg-[#58CC02]' },
            { id: 'writing', name: 'Viết', icon: PenTool, activeBg: 'bg-[#FF8A3D]' },
          ] as const
        ).map((s) => {
          const Icon = s.icon;
          const active = current.sectionId === s.id;
          const pts = exam.sections.find((sec) => sec.id === s.id)?.points ?? 0;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => jumpToSection(s.id)}
              className={cn(
                'min-h-[42px] px-2 py-1.5 rounded-xl font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all',
                active ? `${s.activeBg} text-white shadow-xs` : 'text-[#64748B] hover:text-[#1E293B]'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{s.name} ({pts}đ)</span>
            </button>
          );
        })}
      </div>

      {/* Main Question Card */}
      <SurfaceCard className="p-4 sm:p-6 space-y-5">
        <div className="space-y-1 border-b-2 border-[#F1F5F9] pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-display font-extrabold text-xs sm:text-sm">
              Trang {currentIdx + 1} / {flatQuestions.length}
            </span>
            <span className="text-xs font-extrabold text-[#64748B] uppercase">
              {current.taskInstructionEn}
            </span>
          </div>
          <p className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] pt-1">
            {q.promptVi}
          </p>
        </div>

        {/* --- KIND 1: LISTEN & CHOOSE PICTURE --- */}
        {q.kind === 'listen_choose_picture' && (
          <div className="space-y-4">
            <ExamAudioPlayer
              audioUrl={q.audioUrl}
              maxReplays={exam.maxAudioReplays}
              usedPlays={audioPlays[q.id] ?? 0}
              onConsumePlay={() =>
                setAudioPlays((p) => ({ ...p, [q.id]: (p[q.id] ?? 0) + 1 }))
              }
              fallbackText={q.transcript}
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {q.options.map((opt) => {
                const selected = rawAns === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('pop');
                      setAnswerFor(q.id, opt.id);
                    }}
                    className={cn(
                      'rounded-2xl border-2 border-b-4 p-2.5 text-center transition-all cursor-pointer flex flex-col items-center gap-2',
                      selected
                        ? 'bg-[#EFF6FF] border-[#1CB0F6] ring-2 ring-[#1CB0F6]/30'
                        : 'bg-white border-[#E6ECF5] hover:border-[#94A3B8]'
                    )}
                  >
                    <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#F8FAFC] relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getMediaUrl(opt.imageUrl)}
                        alt={`Picture ${opt.id.toUpperCase()}`}
                        className="w-full h-full object-contain p-1"
                      />
                      <span
                        className={cn(
                          'absolute top-1.5 left-1.5 w-7 h-7 rounded-full font-display font-extrabold text-sm flex items-center justify-center',
                          selected ? 'bg-[#1CB0F6] text-white' : 'bg-white/95 text-[#1E293B] border border-[#E6ECF5]'
                        )}
                      >
                        {opt.id.toUpperCase()}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* --- KIND 2: LISTEN & TICK / CROSS --- */}
        {q.kind === 'listen_tick_cross' && (
          <div className="space-y-4">
            <ExamAudioPlayer
              audioUrl={q.audioUrl}
              maxReplays={exam.maxAudioReplays}
              usedPlays={audioPlays[q.id] ?? 0}
              onConsumePlay={() =>
                setAudioPlays((p) => ({ ...p, [q.id]: (p[q.id] ?? 0) + 1 }))
              }
              fallbackText={q.transcript}
            />
            <div className="max-w-sm mx-auto aspect-[4/3] rounded-2xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E6ECF5] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getMediaUrl(q.imageUrl)}
                alt="Listening prompt"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('pop');
                  setAnswerFor(q.id, 'tick');
                }}
                className={cn(
                  'min-h-[60px] rounded-2xl border-2 border-b-4 font-display font-extrabold text-lg sm:text-xl flex items-center justify-center gap-2 cursor-pointer transition-all',
                  rawAns === 'tick'
                    ? 'bg-[#58CC02] text-white border-[#46A302] scale-[1.02]'
                    : 'bg-white text-[#166534] border-[#BBF7D0] hover:bg-[#F7FEE7]'
                )}
              >
                <Check className="w-6 h-6" /> ĐÚNG (✓)
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('pop');
                  setAnswerFor(q.id, 'cross');
                }}
                className={cn(
                  'min-h-[60px] rounded-2xl border-2 border-b-4 font-display font-extrabold text-lg sm:text-xl flex items-center justify-center gap-2 cursor-pointer transition-all',
                  rawAns === 'cross'
                    ? 'bg-[#FF5C6C] text-white border-[#E11D48] scale-[1.02]'
                    : 'bg-white text-[#BE123C] border-[#FECDD3] hover:bg-[#FFF1F2]'
                )}
              >
                <X className="w-6 h-6" /> SAI (✗)
              </button>
            </div>
          </div>
        )}

        {/* --- KIND 3: LISTEN & NUMBER (1–4, Tap-to-Number) --- */}
        {q.kind === 'listen_number' && (
          <div className="space-y-4">
            <ExamAudioPlayer
              audioUrl={q.audioUrl}
              maxReplays={exam.maxAudioReplays}
              usedPlays={audioPlays[q.id] ?? 0}
              onConsumePlay={() =>
                setAudioPlays((p) => ({ ...p, [q.id]: (p[q.id] ?? 0) + 1 }))
              }
              fallbackText={q.transcript}
              label="Bấm nghe 4 câu liên tiếp"
            />
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#475569]">
              <span>👆 Chạm lần lượt từng bức tranh theo thứ tự 1 → 2 → 3 → 4 (chạm lại để gỡ số)</span>
              <button
                type="button"
                onClick={() => setAnswerFor(q.id, {})}
                className="text-[#1CB0F6] hover:underline shrink-0 cursor-pointer"
              >
                Đặt lại số
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {q.items.map((item) => {
                const currentMap = (rawAns as Record<string, number> | undefined) ?? {};
                const assignedNum = currentMap[item.id];
                const handleTapPicture = () => {
                  audioManager.playSfx('pop');
                  const nextMap = { ...currentMap };
                  if (assignedNum) {
                    delete nextMap[item.id];
                  } else {
                    // Find smallest available number 1..items.length
                    const usedNums = new Set(Object.values(nextMap));
                    let nextNum = 1;
                    while (usedNums.has(nextNum) && nextNum <= q.items.length) nextNum++;
                    if (nextNum <= q.items.length) {
                      nextMap[item.id] = nextNum;
                    }
                  }
                  setAnswerFor(q.id, nextMap);
                };
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={handleTapPicture}
                    className={cn(
                      'relative rounded-2xl border-2 border-b-4 p-2 transition-all cursor-pointer',
                      assignedNum
                        ? 'bg-[#EFF6FF] border-[#1CB0F6]'
                        : 'bg-white border-[#E6ECF5] hover:border-[#94A3B8]'
                    )}
                  >
                    <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F8FAFC]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getMediaUrl(item.imageUrl)}
                        alt="Numbering picture"
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <span
                      className={cn(
                        'absolute top-3 right-3 w-10 h-10 rounded-full font-display font-extrabold text-xl flex items-center justify-center border-2 shadow-sm',
                        assignedNum
                          ? 'bg-[#1CB0F6] text-white border-white'
                          : 'bg-white/95 text-[#94A3B8] border-[#CBD5E1]'
                      )}
                    >
                      {assignedNum ?? '?'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* --- KIND 4: MULTIPLE CHOICE --- */}
        {q.kind === 'multiple_choice' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-4 font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
              {q.questionText}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {q.options.map((opt) => {
                const selected = rawAns === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('pop');
                      setAnswerFor(q.id, opt.id);
                    }}
                    className={cn(
                      'min-h-[56px] px-4 py-3 rounded-2xl border-2 border-b-4 text-left font-display font-bold text-base sm:text-lg flex items-center gap-3 cursor-pointer transition-all',
                      selected
                        ? 'bg-[#EFF6FF] border-[#1CB0F6] text-[#0369A1]'
                        : 'bg-white border-[#E6ECF5] text-[#1E293B] hover:border-[#94A3B8]'
                    )}
                  >
                    <span
                      className={cn(
                        'w-8 h-8 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0',
                        selected ? 'bg-[#1CB0F6] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                      )}
                    >
                      {opt.id.toUpperCase()}
                    </span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* --- KIND 5: READING COMPREHENSION (Passage + 6 Sub-Questions) --- */}
        {q.kind === 'reading_comprehension' && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#FDE68A] p-4 sm:p-5 space-y-2">
              {q.passageTitle && (
                <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#B45309]">
                  📖 {q.passageTitle}
                </h3>
              )}
              <p className="text-base sm:text-lg font-bold leading-relaxed text-[#1E293B]">
                {q.passageEn}
              </p>
            </div>

            <div className="space-y-3">
              {q.subQuestions.map((sq, sIdx) => {
                const rec = (rawAns as Record<string, string> | undefined) ?? {};
                const picked = rec[sq.id];
                return (
                  <div
                    key={sq.id}
                    className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3.5 sm:p-4 space-y-2.5"
                  >
                    <p className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
                      {sIdx + 1}. {sq.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {sq.options.map((opt) => {
                        const selected = picked === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              audioManager.playSfx('pop');
                              setAnswerFor(q.id, { ...rec, [sq.id]: opt.id });
                            }}
                            className={cn(
                              'min-h-[48px] px-3.5 py-2 rounded-xl border-2 text-left font-display font-bold text-sm sm:text-base cursor-pointer transition-all',
                              selected
                                ? 'bg-[#58CC02] text-white border-[#46A302]'
                                : 'bg-white text-[#1E293B] border-[#E6ECF5] hover:border-[#58CC02]'
                            )}
                          >
                            {opt.text}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* --- KIND 6: FILL IN BLANK --- */}
        {q.kind === 'fill_in_blank' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-4 sm:p-5 font-display font-extrabold text-lg sm:text-2xl text-[#1E293B] leading-relaxed">
              {q.sentenceWithBlank.split('_____').map((part, i, arr) => (
                <React.Fragment key={i}>
                  {part}
                  {i < arr.length - 1 && (
                    <span className="inline-block min-w-[90px] mx-1.5 px-3 py-0.5 rounded-xl border-b-4 border-[#1CB0F6] bg-[#EFF6FF] text-[#0284C7] text-center">
                      {typeof rawAns === 'string' && rawAns.trim() ? rawAns : '.....'}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>

            {q.wordBank && q.wordBank.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {[...q.wordBank].sort((a, b) => a.localeCompare(b)).map((word) => {
                  const selected = rawAns === word;
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() => {
                        audioManager.playSfx('pop');
                        setAnswerFor(q.id, word);
                      }}
                      className={cn(
                        'min-h-[50px] px-5 py-2 rounded-2xl border-2 border-b-4 font-display font-extrabold text-base sm:text-lg cursor-pointer transition-all',
                        selected
                          ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                          : 'bg-white text-[#1E293B] border-[#E6ECF5] hover:border-[#1CB0F6]'
                      )}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div>
                <label className="block text-sm font-bold text-[#64748B] mb-1.5">
                  Gõ từ còn thiếu vào ô dưới đây (không phân biệt chữ hoa/thường):
                </label>
                <input
                  type="text"
                  value={typeof rawAns === 'string' ? rawAns : ''}
                  onChange={(e) => setAnswerFor(q.id, e.target.value)}
                  placeholder="Nhập câu trả lời..."
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="text"
                  lang="en"
                  className="w-full min-h-[54px] px-4 rounded-2xl border-2 border-[#CBD5E1] focus:border-[#1CB0F6] focus:outline-none font-display font-extrabold text-xl text-[#1E293B] bg-white"
                />
              </div>
            )}
          </div>
        )}

        {/* --- KIND 7: REORDER WORDS (Tap-to-Move) --- */}
        {q.kind === 'reorder_words' && (
          <ExamReorderField
            chunks={q.chunks}
            hintVi={q.hintVi}
            selectedChunks={Array.isArray(rawAns) ? (rawAns as string[]) : []}
            onChange={(next) => setAnswerFor(q.id, next)}
          />
        )}
      </SurfaceCard>

      {/* Fixed Bottom Navigation Bar (Thumb Zone!) */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur border-t-2 border-[#E6ECF5] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <KidButton
            variant="ghost"
            size="md"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="flex-1 sm:flex-none"
          >
            <ChevronLeft className="w-5 h-5" /> Câu trước
          </KidButton>

          {currentIdx < flatQuestions.length - 1 ? (
            <KidButton
              variant="primary"
              size="md"
              onClick={() => setCurrentIdx((i) => Math.min(flatQuestions.length - 1, i + 1))}
              className="flex-1 sm:flex-none sm:min-w-[180px]"
            >
              Câu tiếp <ChevronRight className="w-5 h-5" />
            </KidButton>
          ) : (
            <KidButton
              variant="success"
              size="md"
              onClick={() => setShowSubmitConfirm(true)}
              className="flex-1 sm:flex-none sm:min-w-[180px]"
            >
              <Send className="w-5 h-5" /> Nộp bài chấm điểm
            </KidButton>
          )}
        </div>
      </div>

      {/* Question Palette Modal */}
      {showPalette && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3">
          <SurfaceCard className="w-full max-w-lg max-h-[82vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-xl text-[#1E293B]">
                📋 Bảng điều hướng câu hỏi ({answered}/{total} ý đã làm)
              </h3>
              <button
                type="button"
                onClick={() => setShowPalette(false)}
                className="w-9 h-9 rounded-xl bg-[#F1F5F9] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(['listening', 'reading', 'writing'] as const).map((secId) => {
              const items = flatQuestions.filter((f) => f.sectionId === secId);
              const pts = exam.sections.find((sec) => sec.id === secId)?.points ?? 0;
              const label =
                secId === 'listening'
                  ? `🎧 Part 1: Listening (${pts.toFixed(1)}đ)`
                  : secId === 'reading'
                    ? `📖 Part 2: Reading (${pts.toFixed(1)}đ)`
                    : `✍️ Part 3: Writing (${pts.toFixed(1)}đ)`;
              return (
                <div key={secId} className="space-y-2">
                  <p className="font-display font-bold text-sm text-[#475569]">{label}</p>
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                    {items.map((item) => {
                      const done = isQuestionAnswered(item.question, answers[item.question.id]);
                      const isCur = item.index === currentIdx;
                      return (
                        <button
                          key={item.question.id}
                          type="button"
                          onClick={() => {
                            setCurrentIdx(item.index);
                            setShowPalette(false);
                          }}
                          className={cn(
                            'h-11 rounded-xl font-display font-extrabold text-sm border-2 cursor-pointer transition-all',
                            isCur
                              ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                              : done
                                ? 'bg-[#ECFDDF] text-[#15803D] border-[#58CC02]'
                                : 'bg-white text-[#64748B] border-[#E6ECF5]'
                          )}
                        >
                          {item.index + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </SurfaceCard>
        </div>
      )}

      {/* Submit Confirm Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <SurfaceCard className="w-full max-w-md text-center space-y-4 p-6">
            <div className="text-4xl">📝</div>
            <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
              Con muốn nộp bài luôn chứ?
            </h3>
            <p className="text-base font-semibold text-[#475569]">
              Con đã hoàn thành <strong className="text-[#16A34A]">{answered}/{total}</strong> ý hỏi.
              {answered < total && (
                <span className="block text-[#EA580C] mt-1">
                  Vẫn còn {total - answered} ý chưa trả lời — con có thể kiểm tra lại hoặc nộp ngay!
                </span>
              )}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <KidButton
                variant="ghost"
                size="md"
                className="flex-1"
                onClick={() => setShowSubmitConfirm(false)}
              >
                Kiểm tra lại
              </KidButton>
              <KidButton variant="success" size="md" className="flex-1" onClick={handleSubmitExam}>
                Chấm điểm ngay!
              </KidButton>
            </div>
          </SurfaceCard>
        </div>
      )}

      {/* Exit Confirm Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <SurfaceCard className="w-full max-w-md text-center space-y-4 p-6">
            <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
              Thoát phòng thi thử?
            </h3>
            <p className="text-base font-semibold text-[#475569]">
              Bài làm đang dở sẽ không được lưu nếu con thoát bây giờ nhé!
            </p>
            <div className="flex gap-2.5 pt-2">
              <KidButton
                variant="primary"
                size="md"
                className="flex-1"
                onClick={() => setShowExitConfirm(false)}
              >
                Làm tiếp
              </KidButton>
              <KidButton
                variant="ghost"
                size="md"
                className="flex-1"
                onClick={() => {
                  audioManager.stop();
                  router.push(`/${grade}/exams`);
                }}
              >
                Thoát ra
              </KidButton>
            </div>
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}

/** Tap-to-move sentence reorder helper inside Exam mode */
function ExamReorderField({
  chunks,
  hintVi,
  selectedChunks,
  onChange,
}: {
  chunks: string[];
  hintVi?: string;
  selectedChunks: string[];
  onChange: (next: string[]) => void;
}) {
  // Track remaining pool preserving duplicates cleanly
  const remaining = useMemo(() => {
    const usedCounts: Record<string, number> = {};
    for (const s of selectedChunks) usedCounts[s] = (usedCounts[s] ?? 0) + 1;
    const pool: string[] = [];
    for (const c of chunks) {
      if ((usedCounts[c] ?? 0) > 0) {
        usedCounts[c] -= 1;
      } else {
        pool.push(c);
      }
    }
    return pool;
  }, [chunks, selectedChunks]);

  return (
    <div className="space-y-4">
      {hintVi && (
        <p className="text-sm sm:text-base font-bold text-[#0369A1] bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl px-3.5 py-2">
          💡 Nghĩa câu: {hintVi}
        </p>
      )}

      {/* Answer Drop Area */}
      <div className="min-h-[76px] rounded-2xl bg-[#FFFDF7] border-2 border-dashed border-[#1CB0F6] p-3 flex flex-wrap items-center gap-2">
        {selectedChunks.length === 0 ? (
          <span className="text-sm font-bold text-[#94A3B8]">
            Chạm vào các thẻ từ bên dưới để ghép câu...
          </span>
        ) : (
          selectedChunks.map((c, idx) => (
            <button
              key={`${c}-${idx}`}
              type="button"
              onClick={() => {
                audioManager.playSfx('pop');
                onChange(selectedChunks.filter((_, i) => i !== idx));
              }}
              className="min-h-[46px] px-4 py-1.5 rounded-xl bg-[#1CB0F6] text-white border-b-4 border-[#1492CE] font-display font-extrabold text-base sm:text-lg cursor-pointer active:translate-y-[2px]"
            >
              {c}
            </button>
          ))
        )}
      </div>

      {/* Remaining Word Chips */}
      <div className="flex flex-wrap gap-2.5">
        {remaining.map((c, idx) => (
          <button
            key={`${c}-${idx}`}
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              onChange([...selectedChunks, c]);
            }}
            className="min-h-[48px] px-4 py-2 rounded-xl bg-white text-[#1E293B] border-2 border-b-4 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-extrabold text-base sm:text-lg cursor-pointer active:translate-y-[2px]"
          >
            {c}
          </button>
        ))}
      </div>

      {selectedChunks.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([])}
          className="text-xs font-extrabold text-[#64748B] hover:text-[#EF4444] cursor-pointer"
        >
          ↺ Xếp lại từ đầu
        </button>
      )}
    </div>
  );
}

