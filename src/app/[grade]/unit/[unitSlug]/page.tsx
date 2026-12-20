import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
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
    </div>
  );
}
