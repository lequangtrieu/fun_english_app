'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Gamepad2,
  Layers,
  Lock,
  Mic,
  NotebookPen,
  Play,
  Presentation,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { GradeMeta } from '@/types/schema';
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
  const unresolvedMistakes = progress.mistakesBank.filter((m) => !m.resolved).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Pocket Dictionary Search Bar across all 160 words (D6) */}
      {vocabIndex.length > 0 && (
        <div className="relative">
          <div className="flex items-center gap-2 rounded-2xl bg-white border-2 border-[#E6ECF5] focus-within:border-[#1CB0F6] px-3.5 py-2 transition-colors">
            <Search className="w-5 h-5 text-[#64748B] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Từ điển bỏ túi Lớp 5: gõ tiếng Anh hoặc tiếng Việt trong ${vocabIndex.length} từ SGK (VD: toothache, đau răng)...`}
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
              {searchResults.length === 0 ? (
                <p className="text-sm font-bold text-[#64748B] text-center py-3">
                  Không tìm thấy từ khớp với &ldquo;{searchQuery}&rdquo; trong 20 Unit Lớp 5.
                </p>
              ) : (
                searchResults.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-2 rounded-xl hover:bg-[#F8FAFC] px-2.5 py-2 border border-transparent hover:border-[#E2E8F0]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => void audioManager.playClip(v.audioUrl, { fallbackText: v.word })}
                        aria-label={`Nghe ${v.word}`}
                        className="w-9 h-9 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0284C7] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] truncate">
                          {v.word}{' '}
                          {v.ipa && <span className="text-xs font-semibold text-[#0284C7]">{v.ipa}</span>}
                        </p>
                        <p className="text-xs font-bold text-[#64748B] truncate">{v.meaningVi}</p>
                      </div>
                    </div>
                    <Link
                      href={`/${meta.id}/unit/${v.unitSlug}`}
                      className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-[#1CB0F6] text-[#0369A1] hover:text-white font-display font-extrabold text-xs shrink-0 transition-colors"
                    >
                      {v.unitIcon} U{v.unitNumber} →
                    </Link>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Hub Actions (Semester Review, Mock Exams, Mistakes Notebook) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Link
          href={`/${meta.id}/semester/${semesterTab}`}
          className="rounded-2xl bg-white border-2 border-[#BFDBFE] hover:border-[#1CB0F6] p-2.5 sm:p-3.5 flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 transition-all active:scale-[0.98]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1CB0F6] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </span>
          <div className="text-center sm:text-left min-w-0">
            <p className="font-display font-extrabold text-xs sm:text-base text-[#1E293B] leading-tight">
              Ôn {semesterTab === 'hk1' ? 'HK1' : 'HK2'}
            </p>
            <p className="text-[11px] font-semibold text-[#64748B] hidden sm:block">
              Review &amp; Tra cứu
            </p>
          </div>
        </Link>

        <Link
          href={`/${meta.id}/exams`}
          className="rounded-2xl bg-gradient-to-b from-[#FEFCE8] to-white border-2 border-[#FDE047] hover:border-[#F59E0B] p-2.5 sm:p-3.5 flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 transition-all active:scale-[0.98]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#FEF08A] text-[#B45309] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </span>
          <div className="text-center sm:text-left min-w-0">
            <p className="font-display font-extrabold text-xs sm:text-base text-[#1E293B] leading-tight">
              Thi thử 10đ
            </p>
            <p className="text-[11px] font-semibold text-[#64748B] hidden sm:block">
              6 Đề chuẩn TT27
            </p>
          </div>
        </Link>

        <Link
          href={`/${meta.id}/mistakes`}
          className="relative rounded-2xl bg-white border-2 border-[#FECDD3] hover:border-[#FF5C6C] p-2.5 sm:p-3.5 flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 transition-all active:scale-[0.98]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0">
            <NotebookPen className="w-5 h-5" />
          </span>
          <div className="text-center sm:text-left min-w-0">
            <p className="font-display font-extrabold text-xs sm:text-base text-[#1E293B] leading-tight">
              Sổ Lỗi Sai
            </p>
            <p className="text-[11px] font-semibold text-[#64748B] hidden sm:block">
              {unresolvedMistakes > 0 ? `${unresolvedMistakes} câu chờ sửa` : 'Sạch bóng!'}
            </p>
          </div>
          {unresolvedMistakes > 0 && (
            <span className="absolute -top-2 -right-1.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#FF5C6C] text-white font-display font-extrabold text-xs flex items-center justify-center shadow-xs">
              {unresolvedMistakes}
            </span>
          )}
        </Link>
      </div>

      {/* Phase 3 & 3.5 Fun & Live Teaching Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Link
          href={`/${meta.id}/games`}
          className="rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] p-2.5 sm:px-3 flex items-center gap-2 transition-all active:scale-[0.98]"
        >
          <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1CB0F6] flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs sm:text-sm text-[#1E293B] truncate">
              Mini-Games
            </p>
            <p className="text-[11px] font-semibold text-[#64748B] truncate">Lật thẻ &amp; Bóng</p>
          </div>
        </Link>

        <Link
          href={`/${meta.id}/speaking`}
          className="rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#7C3AED] p-2.5 sm:px-3 flex items-center gap-2 transition-all active:scale-[0.98]"
        >
          <span className="w-9 h-9 rounded-xl bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs sm:text-sm text-[#1E293B] truncate">
              Luyện Nói
            </p>
            <p className="text-[11px] font-semibold text-[#64748B] truncate">Ghi âm &amp; Đọc to</p>
          </div>
        </Link>

        <Link
          href={`/${meta.id}/rewards`}
          className="rounded-2xl bg-gradient-to-r from-[#FEFCE8] to-white border-2 border-[#FDE047] hover:border-[#EAB308] p-2.5 sm:px-3 flex items-center gap-2 transition-all active:scale-[0.98]"
        >
          <span className="w-9 h-9 rounded-xl bg-[#FEF08A] text-[#B45309] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs sm:text-sm text-[#1E293B] truncate">
              Huy hiệu &amp; Quà
            </p>
            <p className="text-[11px] font-semibold text-[#B45309] truncate">
              {progress.gamification.rewardCoins} Xu • {progress.gamification.unlockedBadges.length}/15
            </p>
          </div>
        </Link>

        <Link
          href={`/${meta.id}/teach`}
          className="rounded-2xl bg-gradient-to-r from-[#F5F3FF] to-white border-2 border-[#DDD6FE] hover:border-[#7C3AED] p-2.5 sm:px-3 flex items-center gap-2 transition-all active:scale-[0.98]"
        >
          <span className="w-9 h-9 rounded-xl bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center shrink-0">
            <Presentation className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-xs sm:text-sm text-[#6D28D9] truncate">
              Góc Giáo viên
            </p>
            <p className="text-[11px] font-semibold text-[#64748B] truncate">Chiếu lớp &amp; In A4</p>
          </div>
        </Link>
      </div>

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

      {/* Progress Overview Strip (Both HK1 & HK2!) */}
      <SurfaceCard
        className={cn(
          'p-4 sm:p-5',
          semesterTab === 'hk1'
            ? 'bg-gradient-to-r from-[#EFF6FF] via-white to-[#FFF7ED] border-[#BFDBFE]'
            : 'bg-gradient-to-r from-[#FFF7ED] via-white to-[#F0FDF4] border-[#FED7AA]'
        )}
      >
        <div className="space-y-1.5">
          <p
            className={cn(
              'inline-flex items-center gap-1.5 text-sm font-extrabold',
              semesterTab === 'hk1' ? 'text-[#1D4ED8]' : 'text-[#C2410C]'
            )}
          >
            <Sparkles className="w-4 h-4" />
            Tiến độ chinh phục {semesterTab === 'hk1' ? 'Học kỳ 1' : 'Học kỳ 2'}
          </p>
          <ProgressBar
            value={pct}
            color="gold"
            label={`Đạt ${earnedStars}/${maxStars} sao vàng`}
          />
        </div>
      </SurfaceCard>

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
