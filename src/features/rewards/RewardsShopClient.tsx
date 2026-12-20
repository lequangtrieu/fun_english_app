'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Award, Check, Coins, Flame, Lock, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import {
  AVATAR_CATALOG,
  BADGE_CATALOG,
  FRAME_CATALOG,
  getAvatarById,
  getFrameById,
} from '@/lib/gamification/catalog';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { MascotCompanion } from '@/components/gamification/MascotCompanion';
import { ProgressBackupCard } from '@/features/rewards/ProgressBackupCard';
import { cn } from '@/lib/cn';

export function RewardsShopClient() {
  const { progress, buyOrEquipAvatar, buyOrEquipFrame } = useProgressStore();
  const [tab, setTab] = useState<'badges' | 'avatars' | 'frames'>('badges');
  const [toast, setToast] = useState<string | null>(null);

  const activeAvatar = getAvatarById(progress.profile.avatarId);
  const activeFrame = getFrameById(progress.gamification.equippedFrame);
  const { totalStars, rewardCoins, streakDays, unlockedBadges, unlockedAvatars, unlockedFrames } =
    progress.gamification;

  const triggerToast = (msg: string, celebrate = false) => {
    setToast(msg);
    if (celebrate) {
      void confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    }
    window.setTimeout(() => setToast(null), 2600);
  };

  return (
    <div className="space-y-5">
      {/* Student Profile Hero + Mascot + Streak Weekend Shield */}
      <SurfaceCard className="bg-gradient-to-br from-[#FEFCE8] via-white to-[#EFF6FF] border-[#FDE047] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                'w-20 h-20 rounded-3xl flex items-center justify-center text-5xl border-4 shadow-sm shrink-0',
                activeAvatar.bgClass,
                activeFrame.ringClass
              )}
            >
              {activeAvatar.emoji}
            </div>
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#E6ECF5] text-xs font-extrabold text-[#6D28D9]">
                {activeFrame.badgeEmoji} {activeFrame.nameVi}
              </span>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] mt-0.5">
                {progress.profile.displayName || 'Bạn nhỏ FunEnglish'}
                {progress.profile.className && (
                  <span className="text-base font-bold text-[#64748B] ml-2">
                    ({progress.profile.className})
                  </span>
                )}
              </h2>
              <p className="text-sm font-bold text-[#475569]">
                Mở khóa {unlockedBadges.length}/{BADGE_CATALOG.length} Huy hiệu • {activeAvatar.nameVi}
              </p>
            </div>
          </div>

          {/* 3 Compact Stat Pills */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] px-3 py-2 text-center">
              <div className="inline-flex items-center gap-1 font-display font-extrabold text-xl text-[#EA580C]">
                <Flame className="w-5 h-5 fill-[#FF8A3D]" /> {streakDays}
              </div>
              <p className="text-[11px] font-extrabold text-[#9A3412]">Ngày Streak</p>
            </div>
            <div className="rounded-2xl bg-[#FEFCE8] border-2 border-[#FDE047] px-3 py-2 text-center">
              <div className="inline-flex items-center gap-1 font-display font-extrabold text-xl text-[#B45309]">
                <Star className="w-5 h-5 fill-[#FFC800]" /> {totalStars}
              </div>
              <p className="text-[11px] font-extrabold text-[#854D0E]">Sao Thành tích</p>
            </div>
            <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC] px-3 py-2 text-center">
              <div className="inline-flex items-center gap-1 font-display font-extrabold text-xl text-[#15803D]">
                <Coins className="w-5 h-5 text-[#16A34A]" /> {rewardCoins}
              </div>
              <p className="text-[11px] font-extrabold text-[#166534]">Xu Đổi Quà</p>
            </div>
          </div>
        </div>

        {/* Weekend Shield + Mascot Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t-2 border-[#FEF08A]/70">
          <MascotCompanion
            mood={unlockedBadges.length >= 3 ? 'celebrate' : 'cheer'}
            size="sm"
            message={
              rewardCoins >= 20
                ? `Con đang có ${rewardCoins} Xu Đổi Quà! Vào chọn Avatar mới thật ngầu nhé!`
                : 'Học bài, chơi Mini-game hoặc luyện nói để nhận thêm Xu Đổi Quà nha!'
            }
          />
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs sm:text-sm font-bold text-[#1D4ED8] shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#1CB0F6] shrink-0" />
            <span>Khiên bảo vệ cuối tuần đang BẬT (nghỉ T7–CN không mất Streak!)</span>
          </div>
        </div>
      </SurfaceCard>

      {toast && (
        <div className="rounded-2xl bg-[#1E293B] text-white font-display font-bold text-center py-3 px-4 shadow-md">
          {toast}
        </div>
      )}

      {/* 3-Tab Switcher */}
      <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]">
        <button
          type="button"
          onClick={() => setTab('badges')}
          className={cn(
            'min-h-[46px] px-2 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer',
            tab === 'badges' ? 'bg-[#1CB0F6] text-white shadow-xs' : 'text-[#64748B]'
          )}
        >
          <Award className="w-4 h-4 shrink-0" />
          <span>Huy hiệu ({unlockedBadges.length}/{BADGE_CATALOG.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('avatars')}
          className={cn(
            'min-h-[46px] px-2 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer',
            tab === 'avatars' ? 'bg-[#FF8A3D] text-white shadow-xs' : 'text-[#64748B]'
          )}
        >
          <span>🎭 Avatar ({unlockedAvatars.length}/{AVATAR_CATALOG.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('frames')}
          className={cn(
            'min-h-[46px] px-2 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer',
            tab === 'frames' ? 'bg-[#7C3AED] text-white shadow-xs' : 'text-[#64748B]'
          )}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Khung ({unlockedFrames.length}/{FRAME_CATALOG.length})</span>
        </button>
      </div>

      {/* TAB 1: 16 BADGES */}
      {tab === 'badges' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BADGE_CATALOG.map((badge) => {
            const earned = unlockedBadges.includes(badge.id);
            return (
              <SurfaceCard
                key={badge.id}
                padded={false}
                className={cn(
                  'p-3.5 text-center space-y-2 transition-all',
                  earned
                    ? 'bg-gradient-to-b from-white to-[#FEFCE8] border-[#FDE047]'
                    : 'bg-[#F8FAFC] border-[#E6ECF5] opacity-65 grayscale'
                )}
              >
                <div className="text-4xl mx-auto leading-none pt-1">{badge.icon}</div>
                <h3 className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] leading-tight">
                  {badge.titleVi}
                </h3>
                <p className="text-xs font-semibold text-[#64748B] leading-snug">{badge.descVi}</p>
                <span
                  className={cn(
                    'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold',
                    earned ? 'bg-[#ECFDDF] text-[#15803D]' : 'bg-[#E2E8F0] text-[#64748B]'
                  )}
                >
                  {earned ? '✅ Đã mở khóa' : '🔒 Chưa mở'}
                </span>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* TAB 2: AVATAR SHOP */}
      {tab === 'avatars' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {AVATAR_CATALOG.map((av) => {
            const owned = unlockedAvatars.includes(av.id);
            const equipped = progress.profile.avatarId === av.id;
            const canBuy = rewardCoins >= av.cost;
            return (
              <SurfaceCard
                key={av.id}
                padded={false}
                className={cn(
                  'p-3.5 text-center flex flex-col justify-between gap-2.5',
                  equipped
                    ? 'border-[#58CC02] bg-[#F7FEE7]'
                    : owned
                      ? 'border-[#BAE6FD] bg-white'
                      : 'border-[#E6ECF5] bg-white'
                )}
              >
                <div className="space-y-1.5">
                  <div
                    className={cn(
                      'w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-4xl border-2 border-white shadow-xs',
                      av.bgClass
                    )}
                  >
                    {av.emoji}
                  </div>
                  <p className="font-display font-extrabold text-base text-[#1E293B]">
                    {av.nameVi}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const ok = buyOrEquipAvatar(av.id);
                    if (!ok) {
                      triggerToast(`Cần ${av.cost} Xu (con còn thiếu ${av.cost - rewardCoins} Xu nhé!)`);
                    } else if (!owned) {
                      triggerToast(`🎉 Chúc mừng! Đã mở khóa & đeo Avatar ${av.nameVi}!`, true);
                    } else {
                      triggerToast(`✨ Đã chọn Avatar ${av.nameVi}!`);
                    }
                  }}
                  className={cn(
                    'min-h-[42px] w-full rounded-xl font-display font-extrabold text-sm inline-flex items-center justify-center gap-1 border-b-4 cursor-pointer transition-all active:translate-y-[2px]',
                    equipped
                      ? 'bg-[#58CC02] text-white border-[#46A302]'
                      : owned
                        ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                        : canBuy
                          ? 'bg-[#FFC800] text-[#713F12] border-[#E0A800]'
                          : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
                  )}
                >
                  {equipped ? (
                    <>
                      <Check className="w-4 h-4" /> Đang dùng
                    </>
                  ) : owned ? (
                    'Chọn dùng'
                  ) : (
                    <>
                      {!canBuy && <Lock className="w-3.5 h-3.5" />}
                      <Coins className="w-3.5 h-3.5" /> {av.cost} Xu
                    </>
                  )}
                </button>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* TAB 3: STICKER FRAMES */}
      {tab === 'frames' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {FRAME_CATALOG.map((fr) => {
            const owned = unlockedFrames.includes(fr.id);
            const equipped = progress.gamification.equippedFrame === fr.id;
            const canBuy = rewardCoins >= fr.cost;
            return (
              <SurfaceCard
                key={fr.id}
                padded={false}
                className={cn(
                  'p-4 text-center flex flex-col justify-between gap-3',
                  equipped ? 'border-[#58CC02] bg-[#F7FEE7]' : 'border-[#E6ECF5] bg-white'
                )}
              >
                <div className="space-y-2">
                  <div
                    className={cn(
                      'w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl border-4',
                      activeAvatar.bgClass,
                      fr.ringClass
                    )}
                  >
                    {activeAvatar.emoji}
                  </div>
                  <p className="font-display font-extrabold text-base text-[#1E293B]">
                    {fr.badgeEmoji} {fr.nameVi}
                  </p>
                  <p className="text-xs font-semibold text-[#64748B]">
                    Đổi màu khung Avatar &amp; Phiếu khen Zalo!
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const ok = buyOrEquipFrame(fr.id);
                    if (!ok) {
                      triggerToast(`Cần ${fr.cost} Xu để mở khóa khung ${fr.nameVi}!`);
                    } else if (!owned) {
                      triggerToast(`✨ Đã mở khóa Khung ${fr.nameVi}!`, true);
                    } else {
                      triggerToast(`Đã đổi sang Khung ${fr.nameVi}!`);
                    }
                  }}
                  className={cn(
                    'min-h-[42px] w-full rounded-xl font-display font-extrabold text-sm inline-flex items-center justify-center gap-1 border-b-4 cursor-pointer transition-all active:translate-y-[2px]',
                    equipped
                      ? 'bg-[#58CC02] text-white border-[#46A302]'
                      : owned
                        ? 'bg-[#7C3AED] text-white border-[#6D28D9]'
                        : canBuy
                          ? 'bg-[#FFC800] text-[#713F12] border-[#E0A800]'
                          : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
                  )}
                >
                  {equipped ? (
                    <>
                      <Check className="w-4 h-4" /> Đang dùng
                    </>
                  ) : owned ? (
                    'Chọn khung'
                  ) : (
                    <>
                      {!canBuy && <Lock className="w-3.5 h-3.5" />}
                      <Coins className="w-3.5 h-3.5" /> {fr.cost} Xu
                    </>
                  )}
                </button>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Backup & Restore Progress (C6) */}
      <ProgressBackupCard onFeedback={triggerToast} />
    </div>
  );
}
