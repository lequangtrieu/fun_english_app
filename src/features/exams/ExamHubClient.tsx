'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  ClipboardCheck,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  Play,
  Trophy,
  History,
} from 'lucide-react';
import type { GradeId, MockExamData, SpeakingPracticeSet } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { SpeakingPracticeClient } from './SpeakingPracticeClient';
import { cn } from '@/lib/cn';

interface ExamHubClientProps {
  grade: GradeId;
  exams: MockExamData[];
  speakingSets: SpeakingPracticeSet[];
}

export function ExamHubClient({ grade, exams, speakingSets }: ExamHubClientProps) {
  const [tab, setTab] = useState<'ck1' | 'ck2' | 'speaking'>('ck1');
  const { progress } = useProgressStore();

  const ck1Exams = exams.filter((e) => e.semester === 'hk1');
  const ck2Exams = exams.filter((e) => e.semester === 'hk2');
  const displayedExams = tab === 'ck1' ? ck1Exams : ck2Exams;

  const getBestScore = (examId: string): number | null => {
    const attempts = progress.examHistory.filter((h) => h.examId === examId);
    if (attempts.length === 0) return null;
    return Math.max(...attempts.map((a) => a.score));
  };

  return (
    <div className="space-y-5">
      {/* Compact TT27 Format Info Banner */}
      <SurfaceCard className="bg-gradient-to-r from-[#FEFCE8] via-white to-[#EFF6FF] border-[#FDE047] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FEF08A] text-[#854D0E] font-display font-extrabold text-xs">
              <ClipboardCheck className="w-3.5 h-3.5" /> Chuẩn Thông tư 27 • Chấm trực tiếp thang 10.0đ
            </span>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
              Cấu trúc 3 kỹ năng trên máy (40 ý × 0.25đ = 10.0đ)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs sm:text-sm font-extrabold">
            <span className="px-2.5 py-1 rounded-xl bg-[#EFF6FF] text-[#0369A1] inline-flex items-center gap-1">
              <Headphones className="w-3.5 h-3.5" /> Nghe 3.0đ
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-[#ECFDDF] text-[#15803D] inline-flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" /> Đọc 3.5đ
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-[#FFF7ED] text-[#C2410C] inline-flex items-center gap-1">
              <PenTool className="w-3.5 h-3.5" /> Viết 3.5đ
            </span>
          </div>
        </div>
      </SurfaceCard>

      {/* Tab Switcher: CK1 | CK2 (+ Speaking nếu bật flag) */}
      <div
        className={cn(
          'grid gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]',
          FEATURE_FLAGS.student.standaloneSpeakingHub ? 'grid-cols-3' : 'grid-cols-2'
        )}
      >
        <button
          type="button"
          onClick={() => setTab('ck1')}
          className={cn(
            'min-h-[46px] px-2 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base cursor-pointer transition-all',
            tab === 'ck1' ? 'bg-[#1CB0F6] text-white shadow-sm' : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📘 Đề CK1 ({ck1Exams.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('ck2')}
          className={cn(
            'min-h-[46px] px-2 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base cursor-pointer transition-all',
            tab === 'ck2' ? 'bg-[#FF8A3D] text-white shadow-sm' : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📙 Đề CK2 ({ck2Exams.length})
        </button>
        {FEATURE_FLAGS.student.standaloneSpeakingHub && (
          <button
            type="button"
            onClick={() => setTab('speaking')}
            className={cn(
              'min-h-[46px] px-2 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1 cursor-pointer transition-all',
              tab === 'speaking'
                ? 'bg-[#7C3AED] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>Speaking</span>
          </button>
        )}
      </div>

      {/* Exam List or Speaking Practice */}
      {tab === 'speaking' && FEATURE_FLAGS.student.standaloneSpeakingHub ? (
        <SpeakingPracticeClient sets={speakingSets} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {displayedExams.map((exam, idx) => {
            const best = getBestScore(exam.id);
            const accent =
              idx === 0
                ? 'border-[#1CB0F6]/50 from-white to-[#F0F9FF]'
                : idx === 1
                  ? 'border-[#58CC02]/50 from-white to-[#F7FEE7]'
                  : 'border-[#FF8A3D]/60 from-white to-[#FFF7ED]';
            return (
              <SurfaceCard
                key={exam.id}
                className={cn('bg-gradient-to-b flex flex-col justify-between gap-4', accent)}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-0.5 rounded-full bg-white border border-[#E6ECF5] font-display font-bold text-xs text-[#475569]">
                      {exam.difficultyLabel ?? `Đề số ${idx + 1}`}
                    </span>
                    {best !== null && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEFCE8] border border-[#FDE047] font-display font-extrabold text-xs text-[#B45309]">
                        <Trophy className="w-3.5 h-3.5 text-[#E0A800]" /> Cao nhất: {best}/10
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-extrabold text-xl text-[#1E293B]">
                    {exam.title}
                  </h3>
                  <p className="text-sm font-semibold text-[#475569]">
                    {exam.subtitleVi ?? 'Đầy đủ Nghe – Đọc – Viết chuẩn SGK Global Success.'}
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs font-bold text-[#64748B] pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {exam.durationMinutes} phút
                    </span>
                    <span>•</span>
                    <span>40 ý hỏi</span>
                    <span>•</span>
                    <span>
                      TT27: {exam.matrixSummary.m1Percent}/{exam.matrixSummary.m2Percent}/
                      {exam.matrixSummary.m3Percent}
                    </span>
                  </div>
                </div>

                <Link href={`/${grade}/exams/${exam.id}`}>
                  <KidButton
                    variant={idx === 2 ? 'coral' : idx === 1 ? 'success' : 'primary'}
                    size="md"
                    className="w-full"
                  >
                    <Play className="w-4 h-4 fill-white" />{' '}
                    {best !== null ? 'Thi thử lại ngay' : 'Bắt đầu làm bài'}
                  </KidButton>
                </Link>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Recent Exam History */}
      {progress.examHistory.length > 0 && tab !== 'speaking' && (
        <SurfaceCard className="space-y-3">
          <h3 className="font-display font-extrabold text-lg text-[#1E293B] inline-flex items-center gap-2">
            <History className="w-5 h-5 text-[#1CB0F6]" /> Lịch sử thi thử gần đây
          </h3>
          <div className="space-y-2">
            {progress.examHistory.slice(0, 5).map((h) => {
              const examObj = exams.find((e) => e.id === h.examId);
              return (
                <div
                  key={h.attemptId}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E6ECF5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-display font-extrabold text-[#1E293B]">
                      {examObj?.title ?? h.examId}
                    </p>
                    <p className="text-xs font-semibold text-[#64748B]">
                      Nghe {h.scoreBySkill.listening}đ • Đọc {h.scoreBySkill.reading}đ • Viết{' '}
                      {h.scoreBySkill.writing}đ
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#0284C7] font-display font-extrabold text-base">
                    {h.score.toFixed(2).replace(/\.00$/, '.0')}/10
                  </span>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}

