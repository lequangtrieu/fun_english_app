'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Copy, Check, Download, X } from 'lucide-react';
import type { GradeId } from '@/types/schema';
import { getGradeNumber } from '@/config/gradeProfiles';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { BADGE_CATALOG, getAvatarById, getFrameById } from '@/lib/gamification/catalog';
import { KidButton } from '@/components/ui/KidButton';
import { lockPageScroll } from '@/lib/ui/scrollLock';

interface PraiseCardModalProps {
  grade?: GradeId;
  activityTitle: string;
  modeLabel: string;
  scoreText: string;
  stars: 1 | 2 | 3;
  badgeLabel: string;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function PraiseCardModal({
  grade,
  activityTitle,
  modeLabel,
  scoreText,
  stars,
  badgeLabel,
  onClose,
}: PraiseCardModalProps) {
  const { progress, updateProfile } = useProgressStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resolvedGrade = grade ?? progress.profile.grade ?? 'e5';
  const gradeNum = getGradeNumber(resolvedGrade);
  const [studentName, setStudentName] = useState(
    progress.profile.displayName || `Bạn nhỏ lớp ${gradeNum}`
  );
  const [className, setClassName] = useState(progress.profile.className || `${gradeNum}A`);
  const [copied, setCopied] = useState(false);

  const todayVi = new Date().toLocaleDateString('vi-VN');
  const avatar = getAvatarById(progress.profile.avatarId);
  const frame = getFrameById(progress.gamification.equippedFrame);
  const streakDays = progress.gamification.streakDays;
  const badgeCount = progress.gamification.unlockedBadges.length;
  const totalBadges = BADGE_CATALOG.length;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 900;
    const H = 1040;
    canvas.width = W;
    canvas.height = H;

    // Warm playful gradient background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#E0F2FE');
    bg.addColorStop(0.5, '#FFFDF7');
    bg.addColorStop(1, '#FFEDD5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Outer white certificate card using Student's Equipped Frame Color!
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = frame.cardAccentHex;
    ctx.lineWidth = 12;
    drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 44);
    ctx.fill();
    ctx.stroke();

    // Inner gold dashed border
    ctx.strokeStyle = '#FFC800';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    drawRoundedRect(ctx, 74, 74, W - 148, H - 148, 32);
    ctx.stroke();
    ctx.setLineDash([]);

    // Brand Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1CB0F6';
    ctx.font = '800 52px "Baloo 2", sans-serif';
    ctx.fillText('FunEnglish', W / 2, 150);

    ctx.fillStyle = '#64748B';
    ctx.font = '700 22px "Nunito", sans-serif';
    ctx.fillText('PHIẾU KHEN TỰ HỌC TIẾNG ANH TIỂU HỌC • GLOBAL SUCCESS', W / 2, 190);

    // Big badge pill
    ctx.fillStyle = '#ECFDDF';
    drawRoundedRect(ctx, W / 2 - 230, 214, 460, 58, 29);
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.font = '800 28px "Baloo 2", sans-serif';
    ctx.fillText(`🏆 ${badgeLabel.toUpperCase()}`, W / 2, 253);

    // Equipped Student Avatar Circle
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = frame.cardAccentHex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W / 2, 338, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '56px sans-serif';
    ctx.fillText(avatar.emoji, W / 2, 358);

    // Student Name & Class
    ctx.fillStyle = '#1E293B';
    ctx.font = '800 54px "Baloo 2", sans-serif';
    ctx.fillText(studentName.trim() || 'Bạn nhỏ chăm chỉ', W / 2, 442);

    ctx.fillStyle = '#FF8A3D';
    ctx.font = '800 30px "Baloo 2", sans-serif';
    ctx.fillText(`Lớp ${className.trim() || String(gradeNum)}  •  ${frame.badgeEmoji} ${frame.nameVi}`, W / 2, 486);

    // Stars row
    ctx.font = '72px sans-serif';
    const starStr = `${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
    ctx.fillText(starStr, W / 2, 574);

    // Activity & Score Box
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 115, 614, W - 230, 190, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0369A1';
    ctx.font = '800 32px "Baloo 2", sans-serif';
    ctx.fillText(activityTitle, W / 2, 672);

    ctx.fillStyle = '#64748B';
    ctx.font = '700 24px "Nunito", sans-serif';
    ctx.fillText(modeLabel, W / 2, 715);

    ctx.fillStyle = '#58CC02';
    ctx.font = '800 38px "Baloo 2", sans-serif';
    ctx.fillText(scoreText, W / 2, 774);

    // Streak & Badges Achievement Strip
    ctx.fillStyle = '#FFF7ED';
    ctx.strokeStyle = '#FED7AA';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 175, 826, W - 350, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C2410C';
    ctx.font = '800 25px "Baloo 2", sans-serif';
    ctx.fillText(
      `🔥 Chuỗi chăm chỉ: ${streakDays} ngày   •   🏅 Huy hiệu: ${badgeCount}/${totalBadges}`,
      W / 2,
      863
    );

    // Footer Date
    ctx.fillStyle = '#64748B';
    ctx.font = '700 23px "Nunito", sans-serif';
    ctx.fillText(`Ngày hoàn thành: ${todayVi}  •  FunEnglish Lớp ${gradeNum}`, W / 2, 932);
  }, [
    activityTitle,
    avatar.emoji,
    badgeCount,
    badgeLabel,
    className,
    frame.badgeEmoji,
    frame.cardAccentHex,
    frame.nameVi,
    gradeNum,
    modeLabel,
    scoreText,
    stars,
    streakDays,
    studentName,
    todayVi,
    totalBadges,
  ]);

  const handleDownload = () => {
    updateProfile(studentName, className);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `FunEnglish-${studentName.replace(/\s+/g, '_')}-${todayVi.replace(/\//g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopyZalo = async () => {
    updateProfile(studentName, className);
    const summary = `🌟 [FunEnglish] Bé ${studentName} (Lớp ${className}) vừa hoàn thành ${activityTitle} — ${modeLabel}!\n🏆 Kết quả: ${scoreText} (${'⭐'.repeat(stars)}) • ${badgeLabel}\n📅 Ngày: ${todayVi}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  useEffect(() => {
    const unlock = lockPageScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border-2 border-[#E6ECF5] max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl mx-auto my-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
            🏅 Phiếu khen gửi Zalo
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-10 h-10 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] flex items-center justify-center text-[#64748B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-extrabold text-[#64748B] mb-1">Tên học sinh</label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#CBD5E1] font-bold text-base focus:outline-none focus:border-[#1CB0F6]"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#64748B] mb-1">Lớp</label>
            <input
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#CBD5E1] font-bold text-base focus:outline-none focus:border-[#1CB0F6]"
            />
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border-2 border-[#E6ECF5] bg-[#F8FAFC]">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <KidButton variant="primary" size="md" className="flex-1" onClick={handleDownload}>
            <Download className="w-5 h-5" /> Tải ảnh phiếu khen
          </KidButton>
          <KidButton variant="secondary" size="md" onClick={handleCopyZalo}>
            {copied ? <Check className="w-5 h-5 text-[#58CC02]" /> : <Copy className="w-5 h-5" />}
            {copied ? 'Đã copy!' : 'Copy tin Zalo'}
          </KidButton>
        </div>
      </div>
    </div>
  );
}
