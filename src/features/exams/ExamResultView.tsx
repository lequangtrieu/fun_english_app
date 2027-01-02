'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Headphones,
  BookOpen,
  PenTool,
  RotateCcw,
  Share2,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { GradeId, MockExamData } from '@/types/schema';
import type { ExamGradingResult } from '@/lib/scoring/examGrading';
import { getTT27Encouragement } from '@/lib/scoring/normalize';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StarRating } from '@/components/ui/StarRating';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { PraiseCardModal } from '@/features/gamification/PraiseCardModal';
import { cn } from '@/lib/cn';

interface ExamResultViewProps {
  grade: GradeId;
  exam: MockExamData;
  result: ExamGradingResult;
  durationSeconds: number;
  unitTitles: Record<string, { number: number; titleEn: string; icon: string }>;
  onRetake: () => void;
}

export function ExamResultView({
  grade,
  exam,
  result,
  durationSeconds,
  unitTitles,
  onRetake,
}: ExamResultViewProps) {
  const [filterMode, setFilterMode] = useState<'wrong' | 'all'>('wrong');
  const [showPraise, setShowPraise] = useState(false);

  const tt27 = getTT27Encouragement(result.totalScore);
  const stars: 1 | 2 | 3 = result.totalScore >= 9 ? 3 : result.totalScore >= 7 ? 2 : 1;
  const mins = Math.floor(durationSeconds / 60);
  const secs = durationSeconds % 60;

  const displayedDetails =
    filterMode === 'wrong'
      ? result.details.filter((d) => !d.isFullyCorrect)
      : result.details;

  return (
    <div className="space-y-5 pb-10">
      {/* Main Score Hero Card */}
      <SurfaceCard className="text-center space-y-5 p-5 sm:p-8 bg-gradient-to-b from-[#FFFDF7] via-white to-[#EFF6FF] border-[#BFDBFE]">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-[#FEFCE8] border-2 border-[#FDE047] mx-auto">
          <Trophy className="w-11 h-11 text-[#E0A800]" />
        </div>

        <div className="space-y-1.5">
          <span className="inline-block px-4 py-1 rounded-full bg-[#ECFDDF] text-[#166534] font-display font-bold text-sm">
            {tt27.labelVi}
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
            Kết quả {exam.title}
          </h1>
          <p className="text-sm sm:text-base font-semibold text-[#475569] max-w-xl mx-auto">
            {tt27.messageVi}
          </p>
        </div>

        {/* Big 10.0 Score */}
        <div className="inline-flex flex-col items-center px-8 py-4 rounded-3xl bg-white border-2 border-[#E6ECF5] shadow-xs">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
            Điểm tổng 3 kỹ năng
          </span>
          <div className="font-display font-extrabold text-5xl sm:text-6xl text-[#1CB0F6] leading-none mt-1">
            {result.totalScore.toFixed(2).replace(/\.00$/, '.0')}
            <span className="text-2xl sm:text-3xl text-[#94A3B8]"> / 10</span>
          </div>
          <p className="text-xs sm:text-sm font-bold text-[#475569] mt-2">
            Đúng {result.correctUnits}/{result.totalUnits} ý • Thời gian: {mins} phút {secs} giây
          </p>
        </div>

        <div className="flex justify-center">
          <StarRating earned={stars} size="lg" />
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
          <KidButton variant="gold" size="lg" onClick={() => setShowPraise(true)}>
            <Share2 className="w-5 h-5" /> Xuất Phiếu điểm gửi Zalo
          </KidButton>
          <KidButton variant="secondary" size="lg" onClick={onRetake}>
            <RotateCcw className="w-5 h-5" /> Làm lại đề này
          </KidButton>
          <Link href={`/${grade}/exams`}>
            <KidButton variant="ghost" size="lg" className="w-full sm:w-auto">
              Về Phòng Thi thử
            </KidButton>
          </Link>
        </div>
      </SurfaceCard>

      {/* Score Breakdown by 3 Skills */}
      <SurfaceCard className="space-y-4">
        <h2 className="font-display font-extrabold text-xl text-[#1E293B]">
          📊 Phân tích điểm theo từng kỹ năng
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display font-extrabold text-[#0369A1]">
                <Headphones className="w-5 h-5" /> Listening
              </span>
              <span className="font-display font-extrabold text-xl text-[#0284C7]">
                {result.scoreBySkill.listening.toFixed(2).replace(/\.00$/, '.0')}/{result.maxBySkill.listening.toFixed(1)}đ
              </span>
            </div>
            <ProgressBar
              value={Math.round((result.scoreBySkill.listening / Math.max(0.1, result.maxBySkill.listening)) * 100)}
              color="sky"
            />
          </div>

          <div className="rounded-2xl bg-[#F7FEE7] border-2 border-[#BBF7D0] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display font-extrabold text-[#15803D]">
                <BookOpen className="w-5 h-5" /> Reading
              </span>
              <span className="font-display font-extrabold text-xl text-[#16A34A]">
                {result.scoreBySkill.reading.toFixed(2).replace(/\.00$/, '.0')}/{result.maxBySkill.reading.toFixed(1)}đ
              </span>
            </div>
            <ProgressBar
              value={Math.round((result.scoreBySkill.reading / Math.max(0.1, result.maxBySkill.reading)) * 100)}
              color="meadow"
            />
          </div>

          <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display font-extrabold text-[#C2410C]">
                <PenTool className="w-5 h-5" /> Writing
              </span>
              <span className="font-display font-extrabold text-xl text-[#EA580C]">
                {result.scoreBySkill.writing.toFixed(2).replace(/\.00$/, '.0')}/{result.maxBySkill.writing.toFixed(1)}đ
              </span>
            </div>
            <ProgressBar
              value={Math.round((result.scoreBySkill.writing / Math.max(0.1, result.maxBySkill.writing)) * 100)}
              color="gold"
            />
          </div>
        </div>
      </SurfaceCard>

      {/* Weak Unit Diagnostics with Direct Jump Links */}
      {result.weakUnits.length > 0 && (
        <SurfaceCard className="border-[#FED7AA] bg-gradient-to-r from-[#FFF7ED] to-white space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-[#EA580C] shrink-0" />
            <div>
              <h2 className="font-display font-extrabold text-xl text-[#1E293B]">
                🎯 Chẩn đoán Unit cần ôn kỹ thêm
              </h2>
              <p className="text-sm font-semibold text-[#64748B]">
                Con bấm trực tiếp vào các Unit dưới đây để củng cố lại ngay nhé!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {result.weakUnits.slice(0, 6).map((w) => {
              const info = unitTitles[w.unitRef];
              return (
                <Link
                  key={w.unitRef}
                  href={`/${grade}/unit/${w.unitRef}`}
                  className="rounded-2xl bg-white border-2 border-[#FED7AA] hover:border-[#FF8A3D] p-3 flex items-center justify-between gap-2 transition-all"
                >
                  <div className="min-w-0">
                    <p className="font-display font-extrabold text-base text-[#1E293B] truncate">
                      {info ? `${info.icon} Unit ${info.number}: ${info.titleEn}` : w.unitRef}
                    </p>
                    <p className="text-xs font-extrabold text-[#EA580C]">
                      Sai {w.wrongCount} ý trong đề này
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FF8A3D] text-white font-display font-bold text-xs shrink-0">
                    Ôn lại <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </SurfaceCard>
      )}

      {/* Detailed Answer Review + Audio Transcript */}
      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-extrabold text-xl text-[#1E293B]">
              🔍 Xem bài chữa chi tiết &amp; Lời băng Nghe
            </h2>
            <p className="text-sm font-semibold text-[#64748B]">
              Ở màn hình chữa bài, con được nghe lại Audio thoải mái không giới hạn lượt!
            </p>
          </div>
          <div className="inline-flex bg-[#F8FAFC] p-1 rounded-2xl border-2 border-[#E6ECF5]">
            <button
              type="button"
              onClick={() => setFilterMode('wrong')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer',
                filterMode === 'wrong' ? 'bg-[#FF5C6C] text-white' : 'text-[#64748B]'
              )}
            >
              Câu sai ({result.details.filter((d) => !d.isFullyCorrect).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer',
                filterMode === 'all' ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
              )}
            >
              Tất cả ({result.details.length})
            </button>
          </div>
        </div>

        {displayedDetails.length === 0 ? (
          <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] p-6 text-center">
            <p className="font-display font-extrabold text-xl text-[#166534]">
              🎉 Xuất sắc tuyệt đối! Không có câu nào sai luôn!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedDetails.map((d, idx) => (
              <div
                key={d.questionId}
                className={cn(
                  'rounded-2xl border-2 p-4 space-y-2.5',
                  d.isFullyCorrect
                    ? 'bg-[#F7FEE7]/60 border-[#BBF7D0]'
                    : 'bg-[#FFF1F2]/50 border-[#FECDD3]'
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {d.isFullyCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-[#58CC02] shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#FF5C6C] shrink-0" />
                    )}
                    <span className="font-display font-extrabold text-base text-[#1E293B]">
                      #{idx + 1} • {d.taskTitle}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-white border border-[#E6ECF5] text-xs font-extrabold text-[#475569]">
                      {d.unitRef.toUpperCase()}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'px-2.5 py-0.5 rounded-full font-display font-extrabold text-xs',
                      d.isFullyCorrect
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FFE4E6] text-[#BE123C]'
                    )}
                  >
                    +{d.earnedPoints.toFixed(2)} / {d.maxPoints.toFixed(2)}đ
                  </span>
                </div>

                {d.questionText && (
                  <p className="font-display font-bold text-base text-[#1E293B]">
                    {d.questionText}
                  </p>
                )}

                {d.audioUrl && (
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    <AudioPlayButton
                      audioUrl={d.audioUrl}
                      fallbackText={d.transcript}
                      size="sm"
                      showSlow={true}
                      label="Nghe lại"
                    />
                    {d.transcript && (
                      <span className="text-sm font-bold text-[#0369A1] bg-[#EFF6FF] px-3 py-1.5 rounded-xl border border-[#BAE6FD]">
                        📝 Lời băng: &ldquo;{d.transcript}&rdquo;
                      </span>
                    )}
                  </div>
                )}

                {!d.subDetails ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div className="rounded-xl bg-white border border-[#E6ECF5] px-3 py-2">
                      <span className="text-xs font-bold text-[#64748B] block">Con chọn:</span>
                      <span
                        className={cn(
                          'font-extrabold',
                          d.isFullyCorrect ? 'text-[#16A34A]' : 'text-[#E11D48]'
                        )}
                      >
                        {d.studentAnswerDisplay}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white border border-[#86EFAC] px-3 py-2">
                      <span className="text-xs font-bold text-[#64748B] block">Đáp án đúng:</span>
                      <span className="font-extrabold text-[#16A34A]">{d.correctAnswerDisplay}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {d.subDetails.map((sd, sIdx) => (
                      <div
                        key={sIdx}
                        className={cn(
                          'rounded-xl px-3 py-2 border text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-1',
                          sd.correct
                            ? 'bg-white border-[#BBF7D0]'
                            : 'bg-white border-[#FECDD3]'
                        )}
                      >
                        <div>
                          <span className="font-bold text-[#1E293B]">
                            {sd.correct ? '✅ ' : '❌ '}
                            {sd.label}
                          </span>
                          <p className="text-xs font-semibold text-[#64748B]">{sd.explanationVi}</p>
                        </div>
                        <div className="text-xs font-extrabold shrink-0">
                          <span className={sd.correct ? 'text-[#16A34A]' : 'text-[#E11D48]'}>
                            Con: {sd.studentText}
                          </span>
                          {!sd.correct && (
                            <span className="text-[#16A34A] ml-2">→ Đúng: {sd.correctText}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-sm font-semibold text-[#334155]">💡 {d.explanationVi}</p>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {showPraise && (
        <PraiseCardModal
          grade={grade}
          activityTitle={exam.title}
          modeLabel={`Thi thử Chuẩn TT27 • L:${result.scoreBySkill.listening} | R:${result.scoreBySkill.reading} | W:${result.scoreBySkill.writing}`}
          scoreText={`${result.totalScore.toFixed(2).replace(/\.00$/, '.0')} / 10 điểm`}
          stars={stars}
          badgeLabel={tt27.labelVi}
          onClose={() => setShowPraise(false)}
        />
      )}
    </div>
  );
}

