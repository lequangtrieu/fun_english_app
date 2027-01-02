import React from 'react';
import { notFound } from 'next/navigation';
import {
  getActiveGradeIds,
  getAllExams,
  getAllReadyUnits,
  getGradeGrammar,
  getGradeMeta,
  isGradeActive,
} from '@/lib/content/loader';
import { getGradeProfile } from '@/config/gradeProfiles';
import {
  TeacherDashboardClient,
  type TeacherExamSummary,
  type TeacherGradeBundle,
  type TeacherGradeOption,
} from '@/features/teacher/TeacherDashboardClient';

export function generateStaticParams() {
  return getActiveGradeIds().map((grade) => ({ grade }));
}

export default async function TeacherGradePage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade } = await params;
  if (!isGradeActive(grade)) {
    notFound();
  }

  const activeGrades = getActiveGradeIds();
  const gradeOptions: TeacherGradeOption[] = activeGrades.map((id) => ({
    id,
    nameVi: getGradeMeta(id).nameVi,
  }));

  const meta = getGradeMeta(grade);
  const profile = getGradeProfile(grade);
  // Loại bỏ mảng phonics (không còn dùng trên UI Giáo viên); chỉ tải đúng 1 khối để giảm ~80% RSC payload
  const units = getAllReadyUnits(grade).map((u) => ({
    ...u,
    phonics: [],
  }));
  const fullExams = profile.teacher.showExamProjector ? getAllExams(grade) : [];
  const exams: TeacherExamSummary[] = fullExams.map((ex) => ({
    id: ex.id,
    titleVi: ex.title,
    semester: ex.semester,
    durationMinutes: ex.durationMinutes,
  }));
  const grammar = profile.teacher.showGrammarModal ? getGradeGrammar(grade) : null;

  const gradeBundle: TeacherGradeBundle = {
    gradeId: grade,
    nameVi: meta.nameVi,
    units,
    exams,
    examPapers: fullExams,
    grammar,
  };

  return <TeacherDashboardClient gradeBundle={gradeBundle} gradeOptions={gradeOptions} />;
}
