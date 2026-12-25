'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, Lock, Presentation, ShieldAlert } from 'lucide-react';
import { sanitizeTeacherRedirectPath } from '@/lib/auth/teacherAuth';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';

export function TeacherLoginClient() {
  const router = useRouter();
  const [passcode, setPasscode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [nextPath, setNextPath] = useState('/teacher');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const rawNext = new URLSearchParams(window.location.search).get('next');
    setNextPath(sanitizeTeacherRedirectPath(rawNext));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setErrorMsg('Vui lòng nhập Mã truy cập Giáo viên.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/teacher-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? 'Không thể xác thực. Vui lòng thử lại.');
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-2">
      <div className="w-full max-w-md space-y-4">
        <SurfaceCard className="p-6 sm:p-8 border-[#DDD6FE] shadow-md space-y-5">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#F5F3FF] border-2 border-[#DDD6FE] text-[#6D28D9] flex items-center justify-center">
              <Presentation className="w-8 h-8" />
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
              Không gian Giáo viên
            </h1>
            <p className="text-sm font-semibold text-[#64748B]">
              Khu vực giảng dạy tách biệt (Chiếu bảng Pro · 12 Ô số Bí mật · Giao bài Zalo).
              Chỉ dành cho Giáo viên.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="teacher-passcode"
                className="block font-display font-bold text-sm text-[#334155]"
              >
                Mã truy cập Giáo viên
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="teacher-passcode"
                  type={showCode ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Nhập mã truy cập..."
                  className="w-full pl-10 pr-11 py-3 rounded-2xl border-2 border-[#CBD5E1] focus:border-[#7C3AED] focus:outline-none text-base font-bold text-[#1E293B]"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((v) => !v)}
                  aria-label={showCode ? 'Ẩn mã truy cập' : 'Hiện mã truy cập'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl text-[#64748B] hover:bg-[#F1F5F9] flex items-center justify-center cursor-pointer"
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-[#FFF1F2] border-2 border-[#FECDD3] px-3.5 py-2.5 flex items-start gap-2 text-sm font-bold text-[#BE123C]">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <KidButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting}
              className="w-full bg-[#7C3AED] border-[#5B21B6] hover:bg-[#6D28D9]"
            >
              {submitting ? 'Đang kiểm tra...' : 'Mở bảng điều khiển Giáo viên'}
            </KidButton>
          </form>

          <div className="pt-2 border-t border-[#E2E8F0] text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#64748B] hover:text-[#1CB0F6]"
            >
              <ArrowLeft className="w-4 h-4" /> Quay về trang Học sinh
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
