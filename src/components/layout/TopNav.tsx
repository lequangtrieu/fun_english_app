'use client';

import React from 'react';
import Link from 'next/link';
import { Flame, Star, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { getAvatarById, getFrameById } from '@/lib/gamification/catalog';
import { cn } from '@/lib/cn';

export function TopNav() {
  const { progress, toggleSfx } = useProgressStore();
  const { totalStars, streakDays, equippedFrame } = progress.gamification;
  const { displayName, className, avatarId } = progress.profile;
  const sfxEnabled = progress.preferences.sfxEnabled;
  const avatar = getAvatarById(avatarId);
  const frame = getFrameById(equippedFrame);

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF7]/95 backdrop-blur border-b-2 border-[#E6ECF5]">
      <div className="max-w-5xl mx-auto px-3 sm:px-4 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 sm:gap-2.5 group focus-visible:outline-none"
        >
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1492CE] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-xl sm:text-2xl text-[#1CB0F6] tracking-tight block">
              Fun<span className="text-[#FF8A3D]">English</span>
            </span>
            <span className="text-xs font-bold text-[#64748B] hidden sm:block">
              Global Success • Tiểu học
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <Link
            href="/e5/rewards"
            title="Hồ sơ, Huy hiệu & Đổi Avatar"
            className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] transition-all"
          >
            <span
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-lg border-2',
                avatar.bgClass,
                frame.ringClass.replace('ring-4', 'ring-2')
              )}
            >
              {avatar.emoji}
            </span>
            <span className="hidden md:inline font-display font-bold text-sm text-[#1E293B]">
              {displayName || 'Huy hiệu'}
              {className && <span className="text-[#64748B] ml-1">({className})</span>}
            </span>
          </Link>

          <Link
            href="/e5/rewards"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FFF7ED] border-2 border-[#FED7AA] font-display font-bold text-sm sm:text-base text-[#EA580C]"
            title="Chuỗi ngày chăm chỉ (có Khiên bảo vệ cuối tuần)"
          >
            <Flame className="w-4 h-4 sm:w-5 sm:h-5 fill-[#FF8A3D] text-[#EA580C]" />
            <span>{streakDays}</span>
          </Link>

          <Link
            href="/e5/rewards"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-bold text-sm sm:text-base text-[#B45309]"
            title="Tổng số sao thành tích"
          >
            <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-[#FFC800] text-[#E0A800]" />
            <span>{totalStars}</span>
          </Link>

          <button
            type="button"
            onClick={toggleSfx}
            aria-label={sfxEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
            title={sfxEnabled ? 'Đang bật hiệu ứng âm thanh' : 'Đã tắt hiệu ứng âm thanh'}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-[#E6ECF5] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer transition-colors"
          >
            {sfxEnabled ? <Volume2 className="w-5 h-5 text-[#1CB0F6]" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
