import React from 'react';
import { notFound } from 'next/navigation';
import { getActiveGradeIds, getAllReadyUnits, getUnitData, isGradeActive } from '@/lib/content/loader';
import { TeacherPresentClient } from '@/features/teacher/TeacherPresentClient';

export function generateStaticParams() {
  return getActiveGradeIds().flatMap((grade) =>
    getAllReadyUnits(grade).map((u) => ({ grade, unitSlug: u.id }))
  );
}

export default async function TeacherPresentPage({
  params,
}: {
  params: Promise<{ grade: string; unitSlug: string }>;
}) {
  const { grade, unitSlug } = await params;
  if (!isGradeActive(grade)) {
    notFound();
  }

  const unit = getUnitData(grade, unitSlug);
  if (!unit) {
    notFound();
  }

  return <TeacherPresentClient unit={unit} />;
}
