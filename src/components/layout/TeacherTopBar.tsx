'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ExternalLink, LogOut, Presentation, ShieldCheck } from 'lucide-react';

export function TeacherTopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  // Không hiện thanh điều khiển trên trang đăng nhập hoặc màn hình chiếu toàn màn hình
  if (pathname === '/teacher/login' || pathname.startsWith('/teacher/present/')) {
    return null;
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/teacher-auth', { method: 'DELETE' });
    } finally {
      router.replace('/teacher/login');
      router.refresh();
    }
  };

  // Suy ra khối hiện tại từ đường dẫn /teacher/<grade> để nút "Xem trang Học sinh" mở đúng khối
  const gradeMatch = pathname.match(/^\/teacher\/(e[1-5])(?:\/|$)/i);
  const studentPreviewHref = gradeMatch ? `/${gradeMatch[1].toLowerCase()}` : '/';

  return (
    <header className="sticky top-0 z-40 bg-[#1E1B4B] text-white border-b-2 border-[#312E81] shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/teacher" className="inline-flex items-center gap-2.5 group">
          <span className="w-10 h-10 rounded-xl bg-[#7C3AED] border-b-4 border-[#5B21B6] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Presentation className="w-5 h-5" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-xl tracking-tight flex items-center gap-1.5">
              FunEnglish <span className="text-[#C4B5FD]">Teacher</span>
            </span>
            <span className="text-[11px] font-bold text-[#A5B4FC] hidden sm:inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Không gian Giáo viên tách biệt
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <a
            href={studentPreviewHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-display font-bold text-xs sm:text-sm text-white inline-flex items-center gap-1.5 transition-colors"
            title="Mở giao diện Học sinh ở tab mới để xem trước"
          >
            <ExternalLink className="w-4 h-4" />
            <span className="hidden sm:inline">Xem trang Học sinh</span>
          </a>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EF4444]/90 hover:bg-[#DC2626] font-display font-bold text-xs sm:text-sm text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            <span>{loggingOut ? 'Đang thoát...' : 'Đăng xuất'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
