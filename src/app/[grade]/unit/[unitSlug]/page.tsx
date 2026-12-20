import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAllReadyUnits, getUnitData } from '@/lib/content/loader';
import { GradeIdSchema } from '@/types/schema';
import { UnitShowcaseClient } from '@/features/unit/UnitShowcaseClient';

export function generateStaticParams() {
  const units = getAllReadyUnits('e5');
  return units.map((u) => ({ grade: 'e5', unitSlug: u.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ grade: string; unitSlug: string }>;
}): Promise<Metadata> {
  const { grade, unitSlug } = await params;
  const parsed = GradeIdSchema.safeParse(grade);
  if (!parsed.success) return {};
  const unit = getUnitData(parsed.data, unitSlug);
  if (!unit) return {};

  const title = `Unit ${unit.number}: ${unit.titleEn} (${unit.titleVi})`;
  const description = `${unit.summaryVi} Gồm ${unit.vocab.length} thẻ từ giọng SGK, ${unit.patterns.length} mẫu câu & ${unit.exercises.length} bài tập tương tác.`;
  const previewImage = unit.vocab[0]?.imageUrl || '/icon-512.png';

  return {
    title,
    description,
    openGraph: {
      title: `${unit.icon} ${title} — FunEnglish`,
      description,
      images: [
        {
          url: previewImage,
          alt: title,
        },
      ],
    },
  };
}

export default async function UnitPage({
  params,
}: {
  params: Promise<{ grade: string; unitSlug: string }>;
}) {
  const { grade, unitSlug } = await params;
  const parsed = GradeIdSchema.safeParse(grade);
  if (!parsed.success) notFound();

  const unit = getUnitData(parsed.data, unitSlug);
  if (!unit) notFound();

  const allUnits = getAllReadyUnits(parsed.data);
  const currentIdx = allUnits.findIndex((u) => u.id === unit.id);
  const prevUnit = currentIdx > 0 ? allUnits[currentIdx - 1] : null;
  const nextUnit = currentIdx >= 0 && currentIdx < allUnits.length - 1 ? allUnits[currentIdx + 1] : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Compact Mobile-First Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/${parsed.data}`}
          aria-label="Quay lại Bản đồ Unit"
          className="w-11 h-11 rounded-2xl border-2 border-[#E6ECF5] bg-white hover:border-[#1CB0F6] flex items-center justify-center text-[#64748B] hover:text-[#1CB0F6] shrink-0 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>

        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="text-3xl sm:text-4xl shrink-0">{unit.icon}</span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#1CB0F6] leading-tight">
              Tiếng Anh 5 • Unit {unit.number}
            </p>
            <h1 className="font-display font-extrabold text-xl sm:text-3xl text-[#1E293B] truncate leading-tight">
              {unit.titleEn}
              <span className="hidden sm:inline text-xl font-bold text-[#64748B]">
                {' '}
                — {unit.titleVi}
              </span>
            </h1>
            <p className="sm:hidden text-xs font-bold text-[#64748B] truncate">{unit.titleVi}</p>
          </div>
        </div>
      </div>

      <UnitShowcaseClient unit={unit} />

      {/* Quick Prev / Next Unit Navigation (D6) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 pt-2 pb-20 md:pb-2">
        {prevUnit ? (
          <Link
            href={`/${parsed.data}/unit/${prevUnit.id}`}
            className="rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] px-3.5 py-3 flex items-center gap-2 transition-all"
          >
            <ChevronLeft className="w-5 h-5 text-[#1CB0F6] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase text-[#64748B]">Unit trước</p>
              <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] truncate">
                {prevUnit.icon} U{prevUnit.number}: {prevUnit.titleEn}
              </p>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextUnit ? (
          <Link
            href={`/${parsed.data}/unit/${nextUnit.id}`}
            className="rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] px-3.5 py-3 flex items-center justify-end gap-2 text-right transition-all"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase text-[#64748B]">Unit tiếp theo</p>
              <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] truncate">
                {nextUnit.icon} U{nextUnit.number}: {nextUnit.titleEn}
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#1CB0F6] shrink-0" />
          </Link>
        ) : (
          <Link
            href={`/${parsed.data}/exams`}
            className="rounded-2xl bg-[#FEFCE8] border-2 border-[#FDE047] hover:border-[#F59E0B] px-3.5 py-3 flex items-center justify-end gap-2 text-right transition-all"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase text-[#B45309]">Hoàn thành 20 Unit!</p>
              <p className="font-display font-extrabold text-sm sm:text-base text-[#92400E] truncate">
                📝 Vào Phòng Thi thử 10đ
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#B45309] shrink-0" />
          </Link>
        )}
      </div>
    </div>
  );
}
