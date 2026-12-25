import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { getActiveGradeIds, getAllReadyUnits, isGradeActive } from '@/lib/content/loader';
import { GamesArcadeClient } from '@/features/games/GamesArcadeClient';

export function generateStaticParams() {
  return getActiveGradeIds().map((grade) => ({ grade }));
}

export default async function GamesPage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade } = await params;
  if (!isGradeActive(grade)) {
    notFound();
  }
  if (!FEATURE_FLAGS.student.standaloneGamesHub) {
    redirect(`/${grade}`);
  }

  const units = getAllReadyUnits(grade);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/${grade}`}
          className="w-11 h-11 rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] flex items-center justify-center text-[#475569] shrink-0"
          aria-label="Quay lại bản đồ Unit"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] leading-tight">
            🎮 Khu Vui Chơi Mini-Games
          </h1>
          <p className="text-sm font-semibold text-[#64748B]">
            Chơi Lật thẻ Trí nhớ &amp; Bong bóng Từ vựng cho cả 20 Unit — thắng game nhận ngay Xu Đổi Quà!
          </p>
        </div>
      </div>

      <GamesArcadeClient units={units} />
    </div>
  );
}
