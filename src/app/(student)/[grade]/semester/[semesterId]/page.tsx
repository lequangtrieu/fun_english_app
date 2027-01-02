import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  getActiveGradeIds,
  getAllExams,
  getAllReadyUnits,
  getGradeGrammar,
  getGradeMeta,
  isGradeActive,
} from '@/lib/content/loader';
import { formatSemesterUnitRange, getGradeProfile } from '@/config/gradeProfiles';
import { SemesterIdSchema } from '@/types/schema';
import { SemesterReviewHub } from '@/features/semester/SemesterReviewHub';
import { deduplicateVerbs, type VerbListEntry } from '@/features/patterns/VerbList';

export function generateStaticParams() {
  return getActiveGradeIds()
    .filter((grade) => getGradeProfile(grade).student.showSemesterReview)
    .flatMap((grade) => [
      { grade, semesterId: 'hk1' },
      { grade, semesterId: 'hk2' },
    ]);
}

export default async function SemesterReviewPage({
  params,
}: {
  params: Promise<{ grade: string; semesterId: string }>;
}) {
  const { grade, semesterId: rawSemester } = await params;
  const sParsed = SemesterIdSchema.safeParse(rawSemester);
  if (!isGradeActive(grade) || !sParsed.success) {
    notFound();
  }

  const profile = getGradeProfile(grade);
  if (!profile.student.showSemesterReview) {
    notFound();
  }

  const semester = sParsed.data;
  const meta = getGradeMeta(grade);
  const year = getAllReadyUnits(grade);
  const units = year.filter((u) => u.semester === semester);
  const grammar = profile.student.showGrammarSheet ? getGradeGrammar(grade) : null;
  const hasExams = profile.student.showMockExams && getAllExams(grade).length > 0;
  const verbs: VerbListEntry[] = deduplicateVerbs(
    year.flatMap((u) =>
      Object.values(u.guided?.lessons ?? {}).flatMap((l) =>
        Object.values(l.choices).flatMap((c) => (c.verb ? [{ ...c.verb, unitNumber: u.number }] : []))
      )
    )
  );
  const isHk1 = semester === 'hk1';
  const rangeLabel = formatSemesterUnitRange(grade, semester);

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
            {isHk1 ? `📘 Ôn tập Học kỳ 1 (${rangeLabel})` : `📙 Ôn tập Học kỳ 2 (${rangeLabel})`}
          </h1>
          <p className="text-sm font-semibold text-[#64748B]">
            {meta.nameVi} • Review chặng SGK, tự chọn Unit &amp; kho tra cứu có audio chuẩn
          </p>
        </div>
      </div>

      <SemesterReviewHub
        grade={grade}
        semester={semester}
        units={units}
        verbs={verbs}
        grammar={grammar}
        hasExams={hasExams}
      />
    </div>
  );
}
