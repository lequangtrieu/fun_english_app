import React from 'react';
import {
  getActiveGradeIds,
  getAllExams,
  getAllReadyUnits,
  getGradeMeta,
} from '@/lib/content/loader';
import {
  TeacherDashboardClient,
  type TeacherExamSummary,
  type TeacherGradeBundle,
} from '@/features/teacher/TeacherDashboardClient';

export default function TeacherHomePage() {
  const activeGrades = getActiveGradeIds();
  const gradeBundles: TeacherGradeBundle[] = activeGrades.map((gradeId) => {
    const meta = getGradeMeta(gradeId);
    // Loại bỏ mảng phonics (không còn dùng trên UI Giáo viên); giữ guided & exercises cho Bảng Lý thuyết & Chữa bài tập
    const units = getAllReadyUnits(gradeId).map((u) => ({
      ...u,
      phonics: [],
    }));
    const exams: TeacherExamSummary[] = getAllExams(gradeId).map((ex) => ({
      id: ex.id,
      titleVi: ex.title,
      semester: ex.semester,
      durationMinutes: ex.durationMinutes,
    }));
    return {
      gradeId,
      nameVi: meta.nameVi,
      units,
      exams,
    };
  });

  return <TeacherDashboardClient gradeBundles={gradeBundles} />;
}
