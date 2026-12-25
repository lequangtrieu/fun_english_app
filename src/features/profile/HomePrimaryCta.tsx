'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { KidButton } from '@/components/ui/KidButton';

export function HomePrimaryCta() {
  const { progress } = useProgressStore();

  // Tìm Unit đầu tiên trong 20 Unit chưa đạt >= 2 sao để gợi ý học tiếp
  let resumeNum = 1;
  let completedCount = 0;
  let foundIncomplete = false;
  for (let i = 1; i <= 20; i++) {
    const slug = `unit-${String(i).padStart(2, '0')}`;
    const u = progress.unitProgress[slug];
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
      <Link href="/e5" className="w-full sm:flex-1">
        <KidButton variant="primary" size="lg" className="w-full">
          🚀 Vào học Lớp 5 ngay <ArrowRight className="w-5 h-5" />
        </KidButton>
      </Link>

      {completedCount > 0 && (
        <Link href={`/e5/unit/${resumeSlug}`} className="w-full sm:w-auto">
          <KidButton variant="success" size="lg" className="w-full sm:w-auto">
            <Play className="w-5 h-5 fill-white" />
            Tiếp tục Unit {resumeNum}
          </KidButton>
        </Link>
      )}
    </div>
  );
}
