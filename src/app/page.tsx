import Link from 'next/link';
import { ArrowRight, BookOpen, Headphones, Sparkles, Trophy } from 'lucide-react';
import { getGradeIndex } from '@/lib/content/loader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { QuickStudentBadge } from '@/features/profile/QuickStudentBadge';

export default function HomePage() {
  const { grades } = getGradeIndex();

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <SurfaceCard className="bg-gradient-to-br from-[#EFF6FF] via-white to-[#FFF7ED] border-[#BFDBFE] p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEFCE8] border-2 border-[#FDE047] font-display font-bold text-sm text-[#B45309]">
              <Sparkles className="w-4 h-4" />
              Global Success • Học vui mỗi ngày, không cần đăng nhập
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#1E293B] leading-tight">
              Chào mừng đến với{' '}
              <span className="text-[#1CB0F6]">Fun</span>
              <span className="text-[#FF8A3D]">English</span>!
            </h1>
            <p className="text-lg font-semibold text-[#475569] leading-relaxed">
              Ôn tập Từ vựng, Mẫu câu, Trọng âm và Luyện thi Tiếng Anh Tiểu học bám sát
              100% sách giáo khoa với giọng đọc chuẩn phòng thu bản ngữ.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/e5">
                <KidButton variant="primary" size="lg">
                  Bắt đầu học Lớp 5 ngay <ArrowRight className="w-5 h-5" />
                </KidButton>
              </Link>
              <Link href="/e5/unit/unit-01">
                <KidButton variant="gold" size="lg">
                  Vào ngay Unit 1 🐬
                </KidButton>
              </Link>
            </div>
          </div>

          <QuickStudentBadge />
        </div>
      </SurfaceCard>

      {/* Feature Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SurfaceCard className="flex items-start gap-3.5">
          <span className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#1CB0F6] flex items-center justify-center shrink-0">
            <Headphones className="w-6 h-6" />
          </span>
          <div>
            <h2 className="font-display font-bold text-xl">Audio Chuẩn SGK</h2>
            <p className="text-base text-[#64748B] font-semibold mt-0.5">
              Giọng bản ngữ phòng thu kèm chế độ nghe chậm 0.8x giúp bé nghe rõ từng âm.
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard className="flex items-start gap-3.5">
          <span className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#FF8A3D] flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </span>
          <div>
            <h2 className="font-display font-bold text-xl">Flashcard & Mẫu câu</h2>
            <p className="text-base text-[#64748B] font-semibold mt-0.5">
              Thẻ lật 3D minh họa sạch không watermark và bảng ghép mẫu câu tương tác.
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard className="flex items-start gap-3.5">
          <span className="w-12 h-12 rounded-2xl bg-[#ECFDDF] text-[#58CC02] flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </span>
          <div>
            <h2 className="font-display font-bold text-xl">Bài tập & Phiếu khen</h2>
            <p className="text-base text-[#64748B] font-semibold mt-0.5">
              180 câu hỏi tương tác trọn HK1 kèm nút xuất Phiếu khen gửi nhóm Zalo lớp!
            </p>
          </div>
        </SurfaceCard>
      </div>

      {/* Grade Selector */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
            Chọn khối lớp của con
          </h2>
          <span className="text-sm font-bold text-[#58CC02]">✅ Lớp 5 HK1 (U1–10) đã sẵn sàng</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {grades.map((g) => {
            const isActive = g.status === 'active';
            const card = (
              <SurfaceCard
                interactive={isActive}
                className={
                  isActive
                    ? 'border-[#1CB0F6] bg-gradient-to-br from-white to-[#EFF6FF]/60 h-full flex flex-col justify-between gap-4'
                    : 'opacity-65 h-full flex flex-col justify-between gap-4'
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className="inline-block px-3 py-1 rounded-full text-xs font-extrabold text-white mb-2"
                      style={{ backgroundColor: g.accentColor }}
                    >
                      {g.id.toUpperCase()}
                    </span>
                    <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                      {g.nameVi}
                    </h3>
                    <p className="text-base font-semibold text-[#64748B] mt-1">{g.subtitleVi}</p>
                  </div>
                </div>
                <div className="pt-2">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#1CB0F6] text-lg">
                      Vào bản đồ Unit <ArrowRight className="w-5 h-5" />
                    </span>
                  ) : (
                    <span className="inline-block px-3 py-1 rounded-xl bg-[#F1F5F9] text-sm font-bold text-[#64748B]">
                      Mở rộng ở Phase 5
                    </span>
                  )}
                </div>
              </SurfaceCard>
            );

            return isActive ? (
              <Link key={g.id} href={`/${g.id}`}>
                {card}
              </Link>
            ) : (
              <div key={g.id}>{card}</div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
