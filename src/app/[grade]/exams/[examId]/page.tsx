import React from 'react';
import { notFound } from 'next/navigation';
import { getAllExams, getExamData, getGradeMeta } from '@/lib/content/loader';
import { GradeIdSchema } from '@/types/schema';
import { ExamRunner } from '@/features/exams/ExamRunner';

export function generateStaticParams() {
  const exams = getAllExams('e5');
  return exams.map((e) => ({ grade: 'e5', examId: e.id }));
}

export default async function TakeExamPage({
  params,
}: {
  params: Promise<{ grade: string; examId: string }>;
}) {
  const { grade: rawGrade, examId } = await params;
  const parsed = GradeIdSchema.safeParse(rawGrade);
  if (!parsed.success || parsed.data !== 'e5') {
    notFound();
  }

  const grade = parsed.data;
  const exam = getExamData(grade, examId);
  if (!exam) {
    notFound();
  }

  const meta = getGradeMeta(grade);
  const unitTitles: Record<string, { number: number; titleEn: string; icon: string }> = {};
  for (const u of meta.units) {
    unitTitles[u.slug] = { number: u.number, titleEn: u.titleEn, icon: u.icon };
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
            📝 {exam.title}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
            {exam.subtitleVi ?? 'Chuẩn Thông tư 27 • Thang 10.0 điểm'}
          </p>
        </div>
      </div>

      <ExamRunner grade={grade} exam={exam} unitTitles={unitTitles} />
    </div>
  );
}

