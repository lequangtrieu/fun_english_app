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
    <div className="space-y-6">
      <div>
        <Link
          href={`/${parsed.data}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#64748B] hover:text-[#1CB0F6] mb-2"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại Bản đồ Unit
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl">{unit.icon}</span>
          <div>
            <span className="text-sm font-extrabold uppercase tracking-wider text-[#1CB0F6]">
              Tiếng Anh 5 • Unit {unit.number}
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#1E293B]">
              {unit.titleEn}{' '}
              <span className="text-xl sm:text-2xl font-bold text-[#64748B]">
                — {unit.titleVi}
              </span>
            </h1>
          </div>
        </div>
        <p className="text-base font-semibold text-[#475569] mt-2">{unit.summaryVi}</p>
      </div>

      <UnitShowcaseClient unit={unit} />
    </div>
  );
}
