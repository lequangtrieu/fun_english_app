import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getActiveGradeIds, getAllExams, getGradeMeta, isGradeActive } from '@/lib/content/loader';
import { getGradeProfile } from '@/config/gradeProfiles';
import { ExamHubClient } from '@/features/exams/ExamHubClient';

export function generateStaticParams() {
  return getActiveGradeIds()
    .filter((grade) => getGradeProfile(grade).student.showMockExams && getAllExams(grade).length > 0)
    .map((grade) => ({ grade }));
}

export default async function ExamsHubPage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade } = await params;
  if (!isGradeActive(grade)) {
    notFound();
  }

  const profile = getGradeProfile(grade);
  const exams = getAllExams(grade);
  if (!profile.student.showMockExams || exams.length === 0) {
    notFound();
  }

  const meta = getGradeMeta(grade);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/${grade}`}
          className="w-11 h-11 rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] flex items-center justify-center text-[#475569] shrink-0"
          aria-label="Quay lại bản đồ Unit"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] leading-tight">
            🏆 Phòng Thi thử Học kỳ — {meta.nameVi}
          </h1>
          <p className="text-sm font-semibold text-[#64748B]">
            {exams.length} Đề thi thử Cuối kỳ 1 &amp; Cuối kỳ 2 chuẩn Thông tư 27
          </p>
        </div>
      </div>

      <ExamHubClient grade={grade} exams={exams} />
    </div>
  );
}
