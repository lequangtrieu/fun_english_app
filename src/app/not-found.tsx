import Link from 'next/link';
import { Home, Map } from 'lucide-react';
import { getActiveGradeIds, getGradeMeta } from '@/lib/content/loader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';

export default function NotFound() {
  const activeGrades = getActiveGradeIds();
  const primaryGrade = activeGrades[0];
  const primaryMeta = primaryGrade ? getGradeMeta(primaryGrade) : null;

  return (
    <div className="max-w-lg mx-auto py-10">
      <SurfaceCard className="text-center py-8 px-6 space-y-5 bg-gradient-to-b from-[#FEFCE8] to-white border-[#FDE047]">
        <div className="text-6xl leading-none" aria-hidden="true">
          🦉
        </div>
        <div className="space-y-1.5">
          <p className="font-display font-extrabold text-sm uppercase tracking-wider text-[#EA580C]">
            Ối! Lạc đường rồi (404)
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
            Cú Mèo Funi không tìm thấy trang này!
          </h1>
          <p className="text-sm sm:text-base font-semibold text-[#64748B]">
            Có thể đường dẫn đã thay đổi hoặc bé gõ nhầm địa chỉ. Quay về Bản đồ Unit để tiếp tục học nhé!
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/"
            className="min-h-[48px] px-5 rounded-2xl bg-[#1CB0F6] hover:bg-[#29B9FF] border-b-4 border-[#1492CE] text-white font-display font-extrabold text-base inline-flex items-center gap-2 transition-all"
          >
            <Home className="w-5 h-5" /> Về Trang chủ
          </Link>
          {primaryGrade && primaryMeta && (
            <Link
              href={`/${primaryGrade}`}
              className="min-h-[48px] px-5 rounded-2xl bg-white hover:bg-[#F8FAFC] border-2 border-b-4 border-[#CBD5E1] text-[#1E293B] font-display font-extrabold text-base inline-flex items-center gap-2 transition-all"
            >
              <Map className="w-5 h-5" /> Bản đồ {primaryMeta.nameVi}
            </Link>
          )}
        </div>
      </SurfaceCard>
    </div>
  );
}
