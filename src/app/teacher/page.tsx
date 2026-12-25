import React from 'react';
import { getActiveGradeIds, getAllReadyUnits, getGradeMeta } from '@/lib/content/loader';
import { TeacherDashboardClient, type TeacherGradeBundle } from '@/features/teacher/TeacherDashboardClient';

export default function TeacherHomePage() {
  const activeGrades = getActiveGradeIds();
  const gradeBundles: TeacherGradeBundle[] = activeGrades.map((gradeId) => {
    const meta = getGradeMeta(gradeId);
    const units = getAllReadyUnits(gradeId);
    return {
      gradeId,
      nameVi: meta.nameVi,
      units,
    };
  });

  return <TeacherDashboardClient gradeBundles={gradeBundles} />;
}
