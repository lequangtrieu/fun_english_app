import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getActiveGradeIds, getAllExams, getAllReadyUnits, getGradeMeta, getUnitData, isGradeActive } from '@/lib/content/loader';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { getGradeProfile } from '@/config/gradeProfiles';
import { UnitShowcaseClient } from '@/features/unit/UnitShowcaseClient';
import { UnitNavFooter } from '@/features/unit/UnitNavFooter';

export function generateStaticParams() {
  return getActiveGradeIds().flatMap((grade) =>
    getAllReadyUnits(grade).map((u) => ({ grade, unitSlug: u.id }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ grade: string; unitSlug: string }>;
}): Promise<Metadata> {
  const { grade, unitSlug } = await params;
  if (!isGradeActive(grade)) return {};
  const unit = getUnitData(grade, unitSlug);
  if (!unit) return {};

  const title = `Unit ${unit.number}: ${unit.titleEn} (${unit.titleVi})`;
  const description = `${unit.summaryVi} Gồm ${unit.vocab.length} thẻ từ giọng SGK, ${unit.patterns.length} mẫu câu & ${unit.exercises.length} bài tập tương tác.`;
  const previewImage = unit.vocab[0]?.imageUrl
    ? getMediaUrl(unit.vocab[0].imageUrl)
    : '/icon-512.png';

  return {
    title,
    description,
    openGraph: {
      title: `${unit.icon} ${title} — FunEnglish`,
      description,
      images: [{ url: previewImage, alt: title }],
    },
  };
}

export default async function UnitPage({
  params,
}: {
  params: Promise<{ grade: string; unitSlug: string }>;
}) {
  const { grade, unitSlug } = await params;
  if (!isGradeActive(grade)) notFound();

  const unit = getUnitData(grade, unitSlug);
  if (!unit) notFound();

  const meta = getGradeMeta(grade);
  const profile = getGradeProfile(grade);
  const hasExams = profile.student.showMockExams && getAllExams(grade).length > 0;
  const allUnits = getAllReadyUnits(grade);
  const currentIdx = allUnits.findIndex((u) => u.id === unit.id);
  const prevUnit = currentIdx > 0 ? allUnits[currentIdx - 1] : null;
  const nextUnit = currentIdx >= 0 && currentIdx < allUnits.length - 1 ? allUnits[currentIdx + 1] : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Compact Mobile-First Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/${grade}`}
          aria-label="Quay lại Bản đồ Unit"
          className="w-11 h-11 rounded-2xl border-2 border-[#E6ECF5] bg-white hover:border-[#1CB0F6] flex items-center justify-center text-[#64748B] hover:text-[#1CB0F6] shrink-0 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>

        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="text-3xl sm:text-4xl shrink-0">{unit.icon}</span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#1CB0F6] leading-tight">
              {meta.nameVi} • Unit {unit.number}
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

      {/* Tự ẩn khi đang ở Focus Mode (?focus=1) */}
      <UnitNavFooter
        grade={grade}
        hasExams={hasExams}
        prevUnit={prevUnit ? { id: prevUnit.id, number: prevUnit.number, titleEn: prevUnit.titleEn, icon: prevUnit.icon } : null}
        nextUnit={nextUnit ? { id: nextUnit.id, number: nextUnit.number, titleEn: nextUnit.titleEn, icon: nextUnit.icon } : null}
      />
    </div>
  );
}
