import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getAllReadyUnits, getGradeMeta } from '@/lib/content/loader';
import { GradeIdSchema, SemesterIdSchema } from '@/types/schema';
import { SemesterReviewHub } from '@/features/semester/SemesterReviewHub';

export function generateStaticParams() {
  return [
    { grade: 'e5', semesterId: 'hk1' },
    { grade: 'e5', semesterId: 'hk2' },
  ];
}

export default async function SemesterReviewPage({
  params,
}: {
  params: Promise<{ grade: string; semesterId: string }>;
}) {
  const { grade: rawGrade, semesterId: rawSemester } = await params;
  const gParsed = GradeIdSchema.safeParse(rawGrade);
  const sParsed = SemesterIdSchema.safeParse(rawSemester);
  if (!gParsed.success || !sParsed.success || gParsed.data !== 'e5') {
    notFound();
  }

  const grade = gParsed.data;
  const semester = sParsed.data;
  const meta = getGradeMeta(grade);
  const units = getAllReadyUnits(grade).filter((u) => u.semester === semester);
  const isHk1 = semester === 'hk1';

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
            {isHk1 ? '📘 Ôn tập Học kỳ 1 (Unit 1–10)' : '📙 Ôn tập Học kỳ 2 (Unit 11–20)'}
          </h1>
          <p className="text-sm font-semibold text-[#64748B]">
            {meta.nameVi} • Review chặng SGK, tự chọn Unit & kho tra cứu có audio chuẩn
          </p>
        </div>
      </div>

      <SemesterReviewHub grade={grade} semester={semester} units={units} />
    </div>
  );
}

