'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Lock,
  Play,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { GradeMeta } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StarRating } from '@/components/ui/StarRating';
import { cn } from '@/lib/cn';

export interface PocketVocabEntry {
  id: string;
  word: string;
  ipa: string;
  meaningVi: string;
  audioUrl: string;
  unitNumber: number;
  unitSlug: string;
  unitIcon: string;
}

export function LearningPathMap({
  meta,
  vocabIndex = [],
}: {
  meta: GradeMeta;
  vocabIndex?: PocketVocabEntry[];
}) {
  const [semesterTab, setSemesterTab] = useState<'hk1' | 'hk2'>('hk1');
  const [searchQuery, setSearchQuery] = useState('');
  const { progress } = useProgressStore();

  const searchResults = useMemo(() => {
    if (!FEATURE_FLAGS.student.pocketDictionary) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return vocabIndex
      .filter(
        (v) =>
          v.word.toLowerCase().includes(q) ||
          v.meaningVi.toLowerCase().includes(q) ||
          `unit ${v.unitNumber}`.includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, vocabIndex]);

  const hk1Units = meta.units.filter((u) => u.semester === 'hk1');
  const hk2Units = meta.units.filter((u) => u.semester === 'hk2');
  const displayedUnits = semesterTab === 'hk1' ? hk1Units : hk2Units;

  const earnedStars = displayedUnits.reduce(
    (sum, u) => sum + (progress.unitProgress[u.slug]?.starsEarned ?? 0),
    0
  );
  const maxStars = displayedUnits.length * 3;
  const pct = Math.round((earnedStars / Math.max(1, maxStars)) * 100);

  // Tự động gợi ý Unit kế tiếp chưa đạt 3 sao trong học kỳ hiện tại
  const nextRecommendedUnit =
    displayedUnits.find((u) => u.ready && (progress.unitProgress[u.slug]?.starsEarned ?? 0) < 3) ??
    displayedUnits[0];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Thanh chọn Học kỳ gọn 1 hàng */}
      <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]">
        <button
          type="button"
          onClick={() => setSemesterTab('hk1')}
          className={cn(
            'min-h-[48px] px-3 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
            semesterTab === 'hk1'
              ? 'bg-[#1CB0F6] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📘 Học kỳ 1 (Unit 1–10)
        </button>
        <button
          type="button"
          onClick={() => setSemesterTab('hk2')}
          className={cn(
            'min-h-[48px] px-3 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
            semesterTab === 'hk2'
              ? 'bg-[#FF8A3D] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          📙 Học kỳ 2 (Unit 11–20)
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

      {/* Tùy chọn Từ điển bỏ túi (ẩn mặc định qua FEATURE_FLAGS để giữ màn hình sạch) */}
      {FEATURE_FLAGS.student.pocketDictionary && vocabIndex.length > 0 && (
        <div className="relative">
          <div className="flex items-center gap-2 rounded-2xl bg-white border-2 border-[#E6ECF5] focus-within:border-[#1CB0F6] px-3.5 py-2">
            <Search className="w-5 h-5 text-[#64748B] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Tìm nhanh trong ${vocabIndex.length} từ SGK...`}
              className="w-full bg-transparent text-sm sm:text-base font-semibold text-[#1E293B] placeholder:text-[#94A3B8] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa tìm kiếm"
                className="w-7 h-7 rounded-lg bg-[#F1F5F9] text-[#64748B] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <div className="mt-2 rounded-2xl bg-white border-2 border-[#BFDBFE] shadow-md p-2.5 space-y-1.5">
              {searchResults.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-2 rounded-xl hover:bg-[#F8FAFC] px-2.5 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => void audioManager.playClip(v.audioUrl, { fallbackText: v.word })}
                      aria-label={`Nghe ${v.word}`}
                      className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="font-display font-extrabold text-sm text-[#1E293B] truncate">
                        {v.word}
                      </p>
                      <p className="text-xs font-bold text-[#64748B] truncate">{v.meaningVi}</p>
                    </div>
                  </div>
                  <Link
                    href={`/${meta.id}/unit/${v.unitSlug}`}
                    className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] text-[#0369A1] font-display font-extrabold text-xs shrink-0"
                  >
                    {v.unitIcon} U{v.unitNumber} →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Danh sách 10 Unit to rõ, dễ chạm ngay trên màn hình đầu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
        {displayedUnits.map((unit) => {
          const uProg = progress.unitProgress[unit.slug];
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

      {/* 4. Đúng 1 khối phụ gọn ở cuối học kỳ: Ôn tập & Thi thử Học kỳ */}
      {FEATURE_FLAGS.student.semesterAndExamsEntry && (
        <SurfaceCard className="p-4 sm:p-5 bg-gradient-to-r from-[#FEFCE8] via-white to-[#EFF6FF] border-[#FDE047] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-display font-extrabold text-lg text-[#1E293B]">
              🏆 Ôn tập &amp; Thi thử {semesterTab === 'hk1' ? 'Học kỳ 1' : 'Học kỳ 2'}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
              Dành cho bé ôn tổng hợp và làm đề thi thử 10 điểm trước kỳ kiểm tra.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href={`/${meta.id}/semester/${semesterTab}`}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-white border-2 border-[#BFDBFE] hover:border-[#1CB0F6] font-display font-extrabold text-sm text-[#1D4ED8] inline-flex items-center gap-1.5"
            >
              <Layers className="w-4 h-4" /> Ôn {semesterTab === 'hk1' ? 'HK1' : 'HK2'}
            </Link>
            <Link
              href={`/${meta.id}/exams`}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#FFC800] hover:bg-[#F59E0B] border-b-4 border-[#D97706] font-display font-extrabold text-sm text-[#713F12] inline-flex items-center gap-1.5"
            >
              <ClipboardCheck className="w-4 h-4" /> Thi thử 10đ
            </Link>
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
