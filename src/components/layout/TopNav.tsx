'use client';

import React from 'react';
import Link from 'next/link';
import { Flame, Star, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { useProgressStore } from '@/lib/storage/useProgressStore';

export function TopNav() {
  const { progress, toggleSfx } = useProgressStore();
  const { totalStars, streakDays } = progress.gamification;
  const { displayName, className } = progress.profile;
  const sfxEnabled = progress.preferences.sfxEnabled;

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF7]/95 backdrop-blur border-b-2 border-[#E6ECF5]">
      <div className="max-w-5xl mx-auto px-4 h-16 sm:h-[72px] flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 group focus-visible:outline-none"
        >
          <span className="w-11 h-11 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1492CE] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Sparkles className="w-6 h-6" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-2xl text-[#1CB0F6] tracking-tight block">
              Fun<span className="text-[#FF8A3D]">English</span>
            </span>
            <span className="text-xs font-bold text-[#64748B] hidden sm:block">
              Global Success • Tiểu học
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {displayName && (
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-sm font-bold text-[#1D4ED8]">
              <span>👋 {displayName}</span>
              {className && <span className="text-[#64748B]">({className})</span>}
            </div>
          )}

          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF7ED] border-2 border-[#FED7AA] font-display font-bold text-[#EA580C]"
            title="Chuỗi ngày chăm chỉ"
          >
            <Flame className="w-5 h-5 fill-[#FF8A3D] text-[#EA580C]" />
            <span>{streakDays}</span>
          </div>

          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-bold text-[#B45309]"
            title="Tổng số sao đã đạt"
          >
            <Star className="w-5 h-5 fill-[#FFC800] text-[#E0A800]" />
            <span>{totalStars}</span>
          </div>

          <button
            type="button"
            onClick={toggleSfx}
            aria-label={sfxEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
            title={sfxEnabled ? 'Đang bật hiệu ứng âm thanh' : 'Đã tắt hiệu ứng âm thanh'}
            className="w-11 h-11 rounded-2xl border-2 border-[#E6ECF5] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer transition-colors"
          >
            {sfxEnabled ? <Volume2 className="w-5 h-5 text-[#1CB0F6]" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
