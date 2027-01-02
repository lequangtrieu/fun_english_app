'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import type { GradeId } from '@/types/schema';

interface NavUnitRef {
  id: string;
  number: number;
  titleEn: string;
  icon: string;
}

interface UnitNavFooterProps {
  grade: GradeId;
  hasExams?: boolean;
  prevUnit: NavUnitRef | null;
  nextUnit: NavUnitRef | null;
}

function UnitNavFooterInner({ grade, hasExams = false, prevUnit, nextUnit }: UnitNavFooterProps) {
  const searchParams = useSearchParams();
  const focusMode =
    FEATURE_FLAGS.student.focusModeSupport && searchParams.get('focus') === '1';

  if (focusMode) return null;

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 pt-2 pb-20 md:pb-2">
      {prevUnit ? (
        <Link
          href={`/${grade}/unit/${prevUnit.id}`}
          className="rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] px-3.5 py-3 flex items-center gap-2 transition-all"
        >
          <ChevronLeft className="w-5 h-5 text-[#1CB0F6] shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase text-[#64748B]">Unit trước</p>
            <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] truncate">
              {prevUnit.icon} U{prevUnit.number}: {prevUnit.titleEn}
            </p>
          </div>
        </Link>
      ) : (
        <div />
      )}

      {nextUnit ? (
        <Link
          href={`/${grade}/unit/${nextUnit.id}`}
          className="rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] px-3.5 py-3 flex items-center justify-end gap-2 text-right transition-all"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase text-[#64748B]">Unit tiếp theo</p>
            <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] truncate">
              {nextUnit.icon} U{nextUnit.number}: {nextUnit.titleEn}
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#1CB0F6] shrink-0" />
        </Link>
      ) : hasExams ? (
        <Link
          href={`/${grade}/exams`}
          className="rounded-2xl bg-[#FEFCE8] border-2 border-[#FDE047] hover:border-[#F59E0B] px-3.5 py-3 flex items-center justify-end gap-2 text-right transition-all"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase text-[#B45309]">Hoàn thành toàn bộ!</p>
            <p className="font-display font-extrabold text-sm sm:text-base text-[#92400E] truncate">
              📝 Vào Phòng Thi thử 10đ
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#B45309] shrink-0" />
        </Link>
      ) : (
        <Link
          href={`/${grade}`}
          className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] hover:border-[#58CC02] px-3.5 py-3 flex items-center justify-end gap-2 text-right transition-all"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase text-[#15803D]">Hoàn thành toàn bộ!</p>
            <p className="font-display font-extrabold text-sm sm:text-base text-[#166534] truncate">
              🗺️ Về Bản đồ Unit
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#15803D] shrink-0" />
        </Link>
      )}
    </div>
  );
}

export function UnitNavFooter(props: UnitNavFooterProps) {
  return (
    <Suspense fallback={null}>
      <UnitNavFooterInner {...props} />
    </Suspense>
  );
}
