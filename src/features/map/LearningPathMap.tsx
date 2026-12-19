'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Lock, Play, Sparkles } from 'lucide-react';
import type { GradeMeta } from '@/types/schema';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StarRating } from '@/components/ui/StarRating';
import { cn } from '@/lib/cn';

export function LearningPathMap({ meta }: { meta: GradeMeta }) {
  const [semesterTab, setSemesterTab] = useState<'hk1' | 'hk2'>('hk1');
  const { progress } = useProgressStore();

  const hk1Units = meta.units.filter((u) => u.semester === 'hk1');
  const hk2Units = meta.units.filter((u) => u.semester === 'hk2');
  const displayedUnits = semesterTab === 'hk1' ? hk1Units : hk2Units;

  const hk1EarnedStars = hk1Units.reduce(
    (sum, u) => sum + (progress.unitProgress[u.slug]?.starsEarned ?? 0),
    0
  );
  const hk1MaxStars = hk1Units.length * 3;
  const hk1Pct = Math.round((hk1EarnedStars / Math.max(1, hk1MaxStars)) * 100);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Compact 1-Row 50/50 Semester Segmented Control */}
      <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]">
        <button
          type="button"
          onClick={() => setSemesterTab('hk1')}
          className={cn(
            'min-h-[46px] px-3 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
            semesterTab === 'hk1'
              ? 'bg-[#1CB0F6] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📘 Học kỳ 1 (U1–10)
        </button>
        <button
          type="button"
          onClick={() => setSemesterTab('hk2')}
          className={cn(
            'min-h-[46px] px-3 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
            semesterTab === 'hk2'
              ? 'bg-[#FF8A3D] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📙 Học kỳ 2 (U11–20)
        </button>
      </div>

      {/* Progress Overview Strip */}
      {semesterTab === 'hk1' && (
        <SurfaceCard className="bg-gradient-to-r from-[#EFF6FF] via-white to-[#FFF7ED] border-[#BFDBFE] p-4 sm:p-5">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1D4ED8]">
              <Sparkles className="w-4 h-4" />
              Tiến độ chinh phục Học kỳ 1
            </p>
            <ProgressBar
              value={hk1Pct}
              color="gold"
              label={`Đạt ${hk1EarnedStars}/${hk1MaxStars} sao vàng`}
            />
          </div>
        </SurfaceCard>
      )}

      {/* Unit Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {displayedUnits.map((unit) => {
          const uProg = progress.unitProgress[unit.slug];
          const stars = uProg?.starsEarned ?? 0;
          const bestScore = uProg?.practiceBestScore ?? 0;

          const card = (
            <SurfaceCard
              interactive={unit.ready}
              padded={false}
              className={cn(
                'p-3.5 sm:p-5 flex items-center justify-between gap-3 h-full',
                unit.ready
                  ? stars === 3
                    ? 'border-[#58CC02] bg-[#F7FEE7]/50'
                    : 'border-[#1CB0F6]/45'
                  : 'opacity-65 bg-[#F8FAFC]'
              )}
            >
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl shrink-0 border-b-4"
                  style={{
                    backgroundColor: `${unit.themeColor}22`,
                    borderColor: `${unit.themeColor}66`,
                  }}
                >
                  {unit.icon}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
                      Unit {unit.number}
                    </span>
                    {stars === 3 && <CheckCircle2 className="w-4 h-4 text-[#58CC02]" />}
                  </div>
                  <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] truncate leading-tight">
                    {unit.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm font-semibold text-[#64748B] truncate">
                    {unit.titleVi}
                  </p>
                  {bestScore > 0 && (
                    <p className="text-xs font-extrabold text-[#58CC02] mt-0.5">
                      Kỷ lục: {bestScore}%
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                {unit.ready ? (
                  <>
                    <StarRating earned={stars} size="sm" />
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[#58CC02] text-white font-display font-bold text-xs sm:text-sm shadow-xs">
                      <Play className="w-3 h-3 fill-white" /> Học
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E2E8F0] text-[#64748B] font-bold text-xs">
                    <Lock className="w-3 h-3" /> Phase 2
                  </span>
                )}
              </div>
            </SurfaceCard>
          );

          return unit.ready ? (
            <Link key={unit.slug} href={`/${meta.id}/unit/${unit.slug}`}>
              {card}
            </Link>
          ) : (
            <div key={unit.slug}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
