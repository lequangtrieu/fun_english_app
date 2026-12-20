import Link from 'next/link';
import { ArrowRight, BookOpen, Headphones, Sparkles, Trophy } from 'lucide-react';
import { getGradeIndex } from '@/lib/content/loader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { QuickStudentBadge } from '@/features/profile/QuickStudentBadge';
import { HomePrimaryCta } from '@/features/profile/HomePrimaryCta';
import { PwaInstallCard } from '@/components/pwa/PwaInstallCard';

export default function HomePage() {
  const { grades } = getGradeIndex();
  const activeGrades = grades.filter((g) => g.status === 'active');
  const upcomingGrades = grades.filter((g) => g.status !== 'active');

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* Compact Above-The-Fold Mobile-First Hero */}
      <SurfaceCard className="bg-gradient-to-br from-[#EFF6FF] via-white to-[#FFF7ED] border-[#BFDBFE] p-5 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
          <div className="md:col-span-2 space-y-3 sm:space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-bold text-xs sm:text-sm text-[#B45309]">
              <Sparkles className="w-3.5 h-3.5" />
              Global Success • Học ngay không cần mật khẩu
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#1E293B] leading-tight">
              Học vui cùng{' '}
              <span className="text-[#1CB0F6]">Fun</span>
              <span className="text-[#FF8A3D]">English</span>!
            </h1>
            <p className="text-base sm:text-lg font-semibold text-[#475569] leading-relaxed">
              Ôn Từ vựng, Mẫu câu, Trọng âm và Bài tập Tiếng Anh Tiểu học bám sát 100% SGK
              với giọng đọc phòng thu bản ngữ.
            </p>
            <HomePrimaryCta />
          </div>

          <QuickStudentBadge />
        </div>
      </SurfaceCard>

      {/* Compact 3-Column Feature Strip (No Vertical Bloat on Mobile!) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <SurfaceCard padded={false} className="p-3 sm:p-5 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3.5">
          <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#EFF6FF] text-[#1CB0F6] flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5 sm:w-6 sm:h-6" />
          </span>
          <div>
            <h2 className="font-display font-bold text-sm sm:text-xl leading-tight">Audio SGK</h2>
            <p className="hidden sm:block text-sm text-[#64748B] font-semibold mt-0.5">
              Giọng bản ngữ chuẩn + chế độ nghe chậm 0.8x.
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard padded={false} className="p-3 sm:p-5 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3.5">
          <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#FFF7ED] text-[#FF8A3D] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
          </span>
          <div>
            <h2 className="font-display font-bold text-sm sm:text-xl leading-tight">Flashcard 3D</h2>
            <p className="hidden sm:block text-sm text-[#64748B] font-semibold mt-0.5">
              Tranh sạch không watermark & bảng ghép câu.
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard padded={false} className="p-3 sm:p-5 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3.5">
          <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#ECFDDF] text-[#58CC02] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
          </span>
          <div>
            <h2 className="font-display font-bold text-sm sm:text-xl leading-tight">Thi thử 10đ</h2>
            <p className="hidden sm:block text-sm text-[#64748B] font-semibold mt-0.5">
              360 bài tập, 6 đề chuẩn TT27 &amp; phiếu khen Zalo.
            </p>
          </div>
        </SurfaceCard>
      </div>

      {/* Active Grade Card + Compact Upcoming Chips */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
            Khối lớp đang mở
          </h2>
          <span className="text-xs sm:text-sm font-bold text-[#58CC02]">✅ Đủ 20 Unit (HK1–HK2)</span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {activeGrades.map((g) => (
            <Link key={g.id} href={`/${g.id}`}>
              <SurfaceCard
                interactive
                className="border-[#1CB0F6] bg-gradient-to-r from-white to-[#EFF6FF]/70 p-4 sm:p-6 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className="w-14 h-14 rounded-2xl text-white font-display font-extrabold text-2xl flex items-center justify-center shrink-0 border-b-4 border-[#1492CE]"
                    style={{ backgroundColor: g.accentColor }}
                  >
                    5
                  </span>
                  <div>
                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
                      {g.nameVi}
                    </h3>
                    <p className="text-sm sm:text-base font-semibold text-[#64748B]">
                      {g.subtitleVi}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-display font-bold text-[#1CB0F6] text-base sm:text-lg shrink-0">
                  Mở bản đồ <ArrowRight className="w-5 h-5" />
                </span>
              </SurfaceCard>
            </Link>
          ))}
        </div>

        {/* Quick Access Bar for Grade 5 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <Link
            href="/e5/semester/hk1"
            className="rounded-2xl bg-white border-2 border-[#BFDBFE] hover:border-[#1CB0F6] p-3 text-center font-display font-extrabold text-xs sm:text-base text-[#1D4ED8] transition-all"
          >
            📘 Ôn Học kỳ 1
          </Link>
          <Link
            href="/e5/semester/hk2"
            className="rounded-2xl bg-white border-2 border-[#FED7AA] hover:border-[#FF8A3D] p-3 text-center font-display font-extrabold text-xs sm:text-base text-[#C2410C] transition-all"
          >
            📙 Ôn Học kỳ 2
          </Link>
          <Link
            href="/e5/exams"
            className="rounded-2xl bg-[#FEFCE8] border-2 border-[#FDE047] hover:border-[#F59E0B] p-3 text-center font-display font-extrabold text-xs sm:text-base text-[#B45309] transition-all"
          >
            🏆 Thi thử 10đ
          </Link>
          <Link
            href="/e5/teach"
            className="rounded-2xl bg-[#F5F3FF] border-2 border-[#DDD6FE] hover:border-[#7C3AED] p-3 text-center font-display font-extrabold text-xs sm:text-base text-[#6D28D9] transition-all"
          >
            👩‍🏫 Góc Giáo viên
          </Link>
        </div>

        {/* Compact Upcoming Grades Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs sm:text-sm font-bold text-[#64748B]">Sắp ra mắt:</span>
          {upcomingGrades.map((g) => (
            <span
              key={g.id}
              className="px-3 py-1 rounded-full bg-white border border-[#E6ECF5] text-xs sm:text-sm font-bold text-[#64748B]"
            >
              {g.nameVi}
            </span>
          ))}
        </div>
      </section>

      {/* PWA Install Shortcut Card (E5) */}
      <PwaInstallCard />
    </div>
  );
}
