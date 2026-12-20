import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getAllReadyUnits, getGradeMeta } from '@/lib/content/loader';
import { GradeIdSchema } from '@/types/schema';
import { LearningPathMap, type PocketVocabEntry } from '@/features/map/LearningPathMap';

export function generateStaticParams() {
  return [{ grade: 'e5' }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ grade: string }>;
}): Promise<Metadata> {
  const { grade } = await params;
  const parsed = GradeIdSchema.safeParse(grade);
  if (!parsed.success || parsed.data !== 'e5') return {};
  const meta = getGradeMeta(parsed.data);
  const title = `Bản đồ ${meta.nameVi} (Unit 1–20)`;
  const description = `Trọn bộ 20 Unit ${meta.bookTitle}: Từ vựng chuẩn giọng SGK, Mẫu câu tương tác, Ôn Học kỳ & 6 Đề thi thử TT27.`;
  return {
    title,
    description,
    openGraph: {
      title: `${title} — FunEnglish`,
      description,
      images: ['/icon-512.png'],
    },
  };
}

export default async function GradeMapPage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade } = await params;
  const parsed = GradeIdSchema.safeParse(grade);
  if (!parsed.success || parsed.data !== 'e5') {
    notFound();
  }

  const meta = getGradeMeta(parsed.data);
  const allUnits = getAllReadyUnits(parsed.data);
  const vocabIndex: PocketVocabEntry[] = allUnits.flatMap((u) =>
    u.vocab.map((v) => ({
      id: v.id,
      word: v.word,
      ipa: v.ipa,
      meaningVi: v.meaningVi,
      audioUrl: v.audioUrl,
      unitNumber: u.number,
      unitSlug: u.id,
      unitIcon: u.icon,
    }))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#64748B] hover:text-[#1CB0F6] mb-1"
          >
            <ArrowLeft className="w-4 h-4" /> Về trang chọn khối
          </Link>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#1E293B]">
            🗺️ Bản đồ Hành trình {meta.nameVi}
          </h1>
          <p className="text-base font-semibold text-[#64748B] mt-1">{meta.bookTitle}</p>
        </div>
        <span className="px-4 py-2 rounded-2xl bg-[#ECFDDF] border-2 border-[#BBF7D0] font-display font-bold text-sm text-[#166534]">
          ✅ Trọn bộ cả năm (Unit 1–20) đã sẵn sàng!
        </span>
      </div>

      <LearningPathMap meta={meta} vocabIndex={vocabIndex} />
    </div>
  );
}
