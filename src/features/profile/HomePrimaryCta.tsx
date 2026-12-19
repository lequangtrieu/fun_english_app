'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { KidButton } from '@/components/ui/KidButton';

export function HomePrimaryCta() {
  const { progress } = useProgressStore();

  // Find the next incomplete HK1 unit to resume, or default to unit-01
  let resumeNum = 1;
  let completedCount = 0;
  for (let i = 1; i <= 10; i++) {
    const slug = `unit-${String(i).padStart(2, '0')}`;
    const u = progress.unitProgress[slug];
    if (u && u.starsEarned >= 2) {
      completedCount++;
    } else if (resumeNum === 1 && completedCount === i - 1) {
      resumeNum = i;
    }
  }
  const resumeSlug = `unit-${String(resumeNum).padStart(2, '0')}`;

  return (
    <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 pt-1">
      <Link href="/e5" className="w-full sm:w-auto">
        <KidButton variant="primary" size="lg" className="w-full sm:w-auto">
          Vào học Lớp 5 ngay <ArrowRight className="w-5 h-5" />
        </KidButton>
      </Link>
      <Link href={`/e5/unit/${resumeSlug}`} className="w-full sm:w-auto">
        <KidButton variant="gold" size="lg" className="w-full sm:w-auto">
          <Sparkles className="w-5 h-5" />
          {completedCount > 0 ? `Tiếp tục Unit ${resumeNum}` : 'Mở ngay Unit 1 🐬'}
        </KidButton>
      </Link>
    </div>
  );
}
