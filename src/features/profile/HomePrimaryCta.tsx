'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import type { GradeId } from '@/types/schema';
import { getGradeNumber } from '@/config/gradeProfiles';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { getUnitProgress } from '@/lib/storage/progressKeys';
import { KidButton } from '@/components/ui/KidButton';

export interface ActiveGradeSummary {
  id: GradeId;
  nameVi: string;
  totalUnits: number;
}

export function HomePrimaryCta({ activeGrades }: { activeGrades: ActiveGradeSummary[] }) {
  const { progress } = useProgressStore();

  const preferredGrade =
    activeGrades.find((g) => g.id === progress.profile.grade) ?? activeGrades[0];
  if (!preferredGrade) return null;

  const gradeNum = getGradeNumber(preferredGrade.id);

  // Tìm Unit đầu tiên trong khối chưa đạt >= 2 sao để gợi ý học tiếp
  let resumeNum = 1;
  let completedCount = 0;
  let foundIncomplete = false;
  for (let i = 1; i <= preferredGrade.totalUnits; i++) {
    const slug = `unit-${String(i).padStart(2, '0')}`;
    const u = getUnitProgress(progress, preferredGrade.id, slug);
    if (u && u.starsEarned >= 2) {
      completedCount++;
    } else if (!foundIncomplete) {
      resumeNum = i;
      foundIncomplete = true;
    }
  }
  const resumeSlug = `unit-${String(resumeNum).padStart(2, '0')}`;

  return (
    <div className="flex flex-col sm:flex-row gap-3 pt-1">
      <Link href={`/${preferredGrade.id}`} className="w-full sm:flex-1">
        <KidButton variant="primary" size="lg" className="w-full">
          🚀 Vào học Lớp {gradeNum} ngay <ArrowRight className="w-5 h-5" />
        </KidButton>
      </Link>

      {completedCount > 0 && (
        <Link href={`/${preferredGrade.id}/unit/${resumeSlug}`} className="w-full sm:w-auto">
          <KidButton variant="success" size="lg" className="w-full sm:w-auto">
            <Play className="w-5 h-5 fill-white" />
            Tiếp tục Unit {resumeNum}
          </KidButton>
        </Link>
      )}
    </div>
  );
}
