import React from 'react';
import { getActiveGradeIds, getAllReadyUnits, getGradeMeta } from '@/lib/content/loader';
import { TeacherDashboardClient, type TeacherGradeBundle } from '@/features/teacher/TeacherDashboardClient';

export default function TeacherHomePage() {
  const activeGrades = getActiveGradeIds();
  const gradeBundles: TeacherGradeBundle[] = activeGrades.map((gradeId) => {
    const meta = getGradeMeta(gradeId);
    // Loại bỏ mảng exercises & guided (chỉ dành cho HS) để giảm ~65% dữ liệu truyền xuống /teacher
    const units = getAllReadyUnits(gradeId).map((u) => ({
      ...u,
      exercises: [],
      guided: undefined,
    }));
    return {
      gradeId,
      nameVi: meta.nameVi,
      units,
    };
  });

  return <TeacherDashboardClient gradeBundles={gradeBundles} />;
}
