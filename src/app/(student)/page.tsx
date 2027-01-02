import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { getGradeIndex } from '@/lib/content/loader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { QuickStudentBadge } from '@/features/profile/QuickStudentBadge';
import { HomePrimaryCta } from '@/features/profile/HomePrimaryCta';

export default function HomePage() {
  const { grades } = getGradeIndex();
  const activeGrades = grades.filter((g) => g.status === 'active');

  return (
    <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6 py-1 sm:py-4">
      {/* Cổng vào học siêu gọn cho học sinh tiểu học (0 nút Giáo viên, 0 nội dung rối) */}
      <SurfaceCard className="bg-gradient-to-br from-[#EFF6FF] via-white to-[#FFF7ED] border-[#BFDBFE] p-5 sm:p-8 space-y-5">
        <div className="space-y-2.5 text-center sm:text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-bold text-xs sm:text-sm text-[#B45309]">
            <Sparkles className="w-3.5 h-3.5" />
            Tiếng Anh Tiểu học Global Success
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#1E293B] leading-tight">
            Hôm nay con học gì cùng{' '}
            <span className="text-[#1CB0F6]">Fun</span>
            <span className="text-[#FF8A3D]">English</span>?
          </h1>
          <p className="text-base sm:text-lg font-semibold text-[#475569] leading-relaxed">
            Học <strong>Từ vựng</strong>, ghép <strong>Mẫu câu</strong> và làm{' '}
            <strong>Bài tập vui</strong> với giọng đọc chuẩn SGK — vào học ngay không cần mật khẩu!
          </p>
        </div>

        {/* 1 Nút hành động chính to rõ (hoặc Học tiếp bài đang dở) */}
        <HomePrimaryCta
          activeGrades={activeGrades.map((g) => ({
            id: g.id,
            nameVi: g.nameVi,
            totalUnits: g.totalUnits,
          }))}
        />
      </SurfaceCard>

      {/* Chọn khối lớp (nếu sau này mở nhiều khối sẽ tự hiện gọn gàng) */}
      {activeGrades.length > 1 && (
        <section className="space-y-3">
          <h2 className="font-display font-extrabold text-xl text-[#1E293B]">
            Chọn lớp của con
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeGrades.map((g) => (
              <Link key={g.id} href={`/${g.id}`}>
                <SurfaceCard
                  interactive
                  className="border-[#1CB0F6] p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-12 h-12 rounded-2xl text-white font-display font-extrabold text-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: g.accentColor }}
                    >
                      {g.id.replace('e', '')}
                    </span>
                    <div>
                      <h3 className="font-display font-extrabold text-lg text-[#1E293B]">
                        {g.nameVi}
                      </h3>
                      <p className="text-xs font-semibold text-[#64748B]">{g.subtitleVi}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[#1CB0F6] shrink-0" />
                </SurfaceCard>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Nhập Tên & Lớp gọn nhẹ để lưu sao trên máy */}
      <QuickStudentBadge />
    </div>
  );
}
