'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Home, RotateCcw } from 'lucide-react';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('FunEnglish runtime error:', error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto py-10">
      <SurfaceCard className="text-center py-8 px-6 space-y-5 bg-gradient-to-b from-[#FFF7ED] to-white border-[#FED7AA]">
        <div className="text-6xl leading-none" aria-hidden="true">
          🦉
        </div>
        <div className="space-y-1.5">
          <p className="font-display font-extrabold text-sm uppercase tracking-wider text-[#EA580C]">
            Có trục trặc nhỏ xíu!
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
            Trang đang nghỉ giải lao một chút
          </h1>
          <p className="text-sm sm:text-base font-semibold text-[#64748B]">
            Đừng lo nhé! Sao ⭐ và tiến độ của bé vẫn được lưu an toàn. Hãy bấm tải lại trang hoặc quay về Trang chủ.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <KidButton variant="primary" size="md" onClick={reset}>
            <RotateCcw className="w-5 h-5" /> Thử tải lại ngay
          </KidButton>
          <Link
            href="/"
            className="min-h-[48px] px-5 rounded-2xl bg-white hover:bg-[#F8FAFC] border-2 border-b-4 border-[#CBD5E1] text-[#1E293B] font-display font-extrabold text-base inline-flex items-center gap-2 transition-all"
          >
            <Home className="w-5 h-5" /> Về Trang chủ
          </Link>
        </div>
      </SurfaceCard>
    </div>
  );
}
