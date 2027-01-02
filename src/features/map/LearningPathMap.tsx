'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Lock,
  Play,
  Sparkles,
} from 'lucide-react';
import type { GradeMeta } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { getGradeProfile } from '@/config/gradeProfiles';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { getUnitProgress } from '@/lib/storage/progressKeys';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StarRating } from '@/components/ui/StarRating';
import { cn } from '@/lib/cn';

export function LearningPathMap({
  meta,
  hasExams = false,
}: {
  meta: GradeMeta;
  hasExams?: boolean;
}) {
  const profile = getGradeProfile(meta.id);
  const [semesterTab, setSemesterTab] = useState<'hk1' | 'hk2'>('hk1');
  const userPickedSemester = useRef(false);
  const { progress, hydrated, setActiveGrade } = useProgressStore();

  useEffect(() => {
    if (hydrated) {
      setActiveGrade(meta.id);
    }
  }, [hydrated, meta.id, setActiveGrade]);

  useEffect(() => {
    if (!hydrated || userPickedSemester.current) return;

    // 1. Ưu tiên học kỳ của Unit học sinh vừa học gần nhất trong khối này
    const unitSemesterMap = new Map(meta.units.map((u) => [u.slug, u.semester]));
    let latestSem: 'hk1' | 'hk2' | null = null;
    let latestTime = '';
    let highestTouchedNum = -1;

    for (const u of meta.units) {
      const up = getUnitProgress(progress, meta.id, u.slug);
      if (!up) continue;
      if (up.completedAt && up.completedAt > latestTime) {
        latestTime = up.completedAt;
        latestSem = unitSemesterMap.get(u.slug) ?? null;
      } else if (
        !latestTime &&
        (up.starsEarned > 0 || up.vocabDone || up.patternsDone) &&
        u.number > highestTouchedNum
      ) {
        highestTouchedNum = u.number;
        latestSem = u.semester;
      }
    }

    if (latestSem) {
      setSemesterTab(latestSem);
      return;
    }

    // 2. Học sinh mới chưa có tiến độ: tự chọn theo lịch năm học (tháng 1–5 -> HK2)
    const month = new Date().getMonth(); // 0 = Jan .. 4 = May
    setSemesterTab(month >= 0 && month <= 4 ? 'hk2' : 'hk1');
  }, [hydrated, meta.id, meta.units, progress]);

  const handlePickSemester = (next: 'hk1' | 'hk2') => {
    userPickedSemester.current = true;
    setSemesterTab(next);
  };

  const hk1Units = meta.units.filter((u) => u.semester === 'hk1');
  const hk2Units = meta.units.filter((u) => u.semester === 'hk2');
  const hk1RangeLabel =
    hk1Units.length > 0
      ? `Unit ${hk1Units[0].number}–${hk1Units[hk1Units.length - 1].number}`
      : 'HK1';
  const hk2RangeLabel =
    hk2Units.length > 0
      ? `Unit ${hk2Units[0].number}–${hk2Units[hk2Units.length - 1].number}`
      : 'HK2';
  const displayedUnits = semesterTab === 'hk1' ? hk1Units : hk2Units;

  const earnedStars = displayedUnits.reduce(
    (sum, u) => sum + (getUnitProgress(progress, meta.id, u.slug)?.starsEarned ?? 0),
    0
  );
  const maxStars = displayedUnits.length * 3;
  const pct = Math.round((earnedStars / Math.max(1, maxStars)) * 100);

  // Tự động gợi ý Unit kế tiếp chưa đạt 3 sao trong học kỳ hiện tại
  const nextRecommendedUnit =
    displayedUnits.find(
      (u) => u.ready && (getUnitProgress(progress, meta.id, u.slug)?.starsEarned ?? 0) < 3
    ) ?? displayedUnits[0];

  const showSemesterBtn = profile.student.showSemesterReview;
  const showExamsBtn = profile.student.showMockExams && hasExams;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Thanh chọn Học kỳ gọn 1 hàng */}
      <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]">
        <button
          type="button"
          onClick={() => handlePickSemester('hk1')}
          className={cn(
            'min-h-[48px] px-3 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
            semesterTab === 'hk1'
              ? 'bg-[#1CB0F6] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📘 Học kỳ 1 ({hk1RangeLabel})
        </button>
        <button
          type="button"
          onClick={() => handlePickSemester('hk2')}
          className={cn(
            'min-h-[48px] px-3 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
            semesterTab === 'hk2'
              ? 'bg-[#FF8A3D] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📙 Học kỳ 2 ({hk2RangeLabel})
        </button>
      </div>

      {/* 2. Thẻ "Học tiếp ngay" + Tiến độ học kỳ (đặt ngay trên đầu để trẻ chạm 1 cái là học) */}
      {nextRecommendedUnit && (
        <SurfaceCard
          className={cn(
            'p-4 sm:p-5 space-y-3',
            semesterTab === 'hk1'
              ? 'bg-gradient-to-r from-[#EFF6FF] via-white to-[#FFF7ED] border-[#BFDBFE]'
              : 'bg-gradient-to-r from-[#FFF7ED] via-white to-[#F0FDF4] border-[#FED7AA]'
          )}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-12 h-12 rounded-2xl bg-white border-2 border-[#E6ECF5] flex items-center justify-center text-2xl shrink-0">
                {nextRecommendedUnit.icon}
              </span>
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  <Sparkles className="w-3.5 h-3.5" /> Gợi ý học tiếp
                </p>
                <p className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] truncate">
                  Unit {nextRecommendedUnit.number}: {nextRecommendedUnit.titleEn}
                </p>
              </div>
            </div>

            <Link
              href={`/${meta.id}/unit/${nextRecommendedUnit.slug}`}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#58CC02] hover:bg-[#46A302] border-b-4 border-[#3E8E00] text-white font-display font-extrabold text-base inline-flex items-center justify-center gap-2 shrink-0 active:translate-y-[2px] transition-all"
            >
              <Play className="w-4 h-4 fill-white" /> Vào học ngay
            </Link>
          </div>

          <ProgressBar
            value={pct}
            color="gold"
            label={`Tiến độ ${semesterTab === 'hk1' ? 'Học kỳ 1' : 'Học kỳ 2'}: ${earnedStars}/${maxStars} sao`}
          />
        </SurfaceCard>
      )}

      {/* 3. Danh sách 10 Unit to rõ, dễ chạm ngay trên màn hình đầu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
        {displayedUnits.map((unit) => {
          const uProg = getUnitProgress(progress, meta.id, unit.slug);
          const stars = uProg?.starsEarned ?? 0;

          const card = (
            <SurfaceCard
              interactive={unit.ready}
              padded={false}
              className={cn(
                'p-4 sm:p-5 flex items-center justify-between gap-3 h-full',
                unit.ready
                  ? stars === 3
                    ? 'border-[#58CC02] bg-[#F7FEE7]/50'
                    : 'border-[#1CB0F6]/45'
                  : 'opacity-65 bg-[#F8FAFC]'
              )}
            >
              <div className="flex items-center gap-3.5 min-w-0">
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
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                {unit.ready ? (
                  <>
                    <StarRating earned={stars} size="sm" />
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[#58CC02] text-white font-display font-bold text-xs sm:text-sm">
                      <Play className="w-3 h-3 fill-white" /> Học
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E2E8F0] text-[#64748B] font-bold text-xs">
                    <Lock className="w-3 h-3" /> Sắp mở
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

      {/* 4. Khối phụ gọn ở cuối học kỳ: Ôn tập & Thi thử Học kỳ (chỉ hiện theo GradeProfile) */}
      {FEATURE_FLAGS.student.semesterAndExamsEntry && (showSemesterBtn || showExamsBtn) && (
        <SurfaceCard className="p-4 sm:p-5 bg-gradient-to-r from-[#FEFCE8] via-white to-[#EFF6FF] border-[#FDE047] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-display font-extrabold text-lg text-[#1E293B]">
              🏆 {showExamsBtn ? 'Ôn tập & Thi thử' : 'Ôn tập tổng hợp'}{' '}
              {semesterTab === 'hk1' ? 'Học kỳ 1' : 'Học kỳ 2'}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
              {showExamsBtn
                ? 'Dành cho bé ôn tổng hợp và làm đề thi thử 10 điểm trước kỳ kiểm tra.'
                : 'Dành cho bé ôn tổng hợp từ vựng, mẫu câu và ngữ pháp trước kỳ kiểm tra.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {showSemesterBtn && (
              <Link
                href={`/${meta.id}/semester/${semesterTab}`}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-white border-2 border-[#BFDBFE] hover:border-[#1CB0F6] font-display font-extrabold text-sm text-[#1D4ED8] inline-flex items-center gap-1.5"
              >
                <Layers className="w-4 h-4" /> Ôn {semesterTab === 'hk1' ? 'HK1' : 'HK2'}
              </Link>
            )}
            {showExamsBtn && (
              <Link
                href={`/${meta.id}/exams`}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#FFC800] hover:bg-[#F59E0B] border-b-4 border-[#D97706] font-display font-extrabold text-sm text-[#713F12] inline-flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-4 h-4" /> Thi thử 10đ
              </Link>
            )}
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
