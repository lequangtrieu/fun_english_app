'use client';

import React from 'react';
import Link from 'next/link';
import { Star, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { getAvatarById } from '@/lib/gamification/catalog';
import { cn } from '@/lib/cn';

export function TopNav() {
  const { progress, toggleSfx } = useProgressStore();
  const { totalStars } = progress.gamification;
  const { displayName, className, avatarId } = progress.profile;
  const sfxEnabled = progress.preferences.sfxEnabled;
  const avatar = getAvatarById(avatarId);

  const profileChip = (
    <span className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-white border-2 border-[#E6ECF5]">
      <span
        className={cn(
          'w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-base sm:text-lg',
          avatar.bgClass
        )}
      >
        {avatar.emoji}
      </span>
      <span className="font-display font-bold text-xs sm:text-sm text-[#1E293B] max-w-[110px] truncate">
        {displayName || 'Bạn nhỏ'}
        {className && <span className="text-[#64748B] ml-1">({className})</span>}
      </span>
    </span>
  );

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF7]/95 backdrop-blur border-b-2 border-[#E6ECF5]">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-5 h-15 sm:h-[68px] flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 group focus-visible:outline-none"
        >
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1492CE] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-xl sm:text-2xl text-[#1CB0F6] tracking-tight block">
              Fun<span className="text-[#FF8A3D]">English</span>
            </span>
            <span className="text-[11px] font-bold text-[#64748B] hidden sm:block">
              Global Success • Tiểu học
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {FEATURE_FLAGS.student.rewardsShop ? (
            <Link href="/e5/rewards" title="Hồ sơ & Huy hiệu">
              {profileChip}
            </Link>
          ) : (
            <Link href="/" title="Đổi tên / lớp của bé">
              {profileChip}
            </Link>
          )}

          <span
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-bold text-sm sm:text-base text-[#B45309]"
            title="Tổng số sao thành tích"
          >
            <Star className="w-4 h-4 fill-[#FFC800] text-[#E0A800]" />
            <span>{totalStars}</span>
          </span>

          <button
            type="button"
            onClick={toggleSfx}
            aria-label={sfxEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
            title={sfxEnabled ? 'Đang bật âm thanh hiệu ứng' : 'Đã tắt âm thanh hiệu ứng'}
            className="w-10 h-10 rounded-2xl border-2 border-[#E6ECF5] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer transition-colors"
          >
            {sfxEnabled ? <Volume2 className="w-5 h-5 text-[#1CB0F6]" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
