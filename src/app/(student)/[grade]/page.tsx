import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  getActiveGradeIds,
  getAllExams,
  getGradeMeta,
  isGradeActive,
} from '@/lib/content/loader';
import { getGradeProfile } from '@/config/gradeProfiles';
import { LearningPathMap } from '@/features/map/LearningPathMap';

export function generateStaticParams() {
  return getActiveGradeIds().map((grade) => ({ grade }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ grade: string }>;
}): Promise<Metadata> {
  const { grade } = await params;
  if (!isGradeActive(grade)) return {};
  const meta = getGradeMeta(grade);
  const profile = getGradeProfile(grade);
  const examsCount = profile.student.showMockExams ? getAllExams(grade).length : 0;
  const total = meta.units.length;
  const title = `Bản đồ ${meta.nameVi} (Unit 1–${total})`;
  const extras: string[] = [];
  if (profile.student.showSemesterReview) extras.push('Ôn Học kỳ');
  if (examsCount > 0) extras.push(`${examsCount} Đề thi thử TT27`);
  const extraText = extras.length > 0 ? `, ${extras.join(' & ')}` : '';
  const description = `Trọn bộ ${total} Unit ${meta.bookTitle}: Từ vựng chuẩn giọng SGK, Mẫu câu tương tác${extraText}.`;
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
  if (!isGradeActive(grade)) {
    notFound();
  }

  const meta = getGradeMeta(grade);
  const profile = getGradeProfile(grade);
  const hasExams = profile.student.showMockExams && getAllExams(grade).length > 0;
  const total = meta.units.length;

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
          ✅ Trọn bộ cả năm (Unit 1–{total}) đã sẵn sàng!
        </span>
      </div>

      <LearningPathMap meta={meta} hasExams={hasExams} />
    </div>
  );
}
