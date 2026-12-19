import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getAllReadyUnits } from '@/lib/content/loader';
import { GradeIdSchema } from '@/types/schema';
import { SpeakingStudioClient } from '@/features/speaking/SpeakingStudioClient';

export function generateStaticParams() {
  return [{ grade: 'e5' }];
}

export default async function SpeakingPage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade: rawGrade } = await params;
  const parsed = GradeIdSchema.safeParse(rawGrade);
  if (!parsed.success || parsed.data !== 'e5') {
    notFound();
  }

  const units = getAllReadyUnits(parsed.data);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/${parsed.data}`}
          className="w-11 h-11 rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] flex items-center justify-center text-[#475569] shrink-0"
          aria-label="Quay lại bản đồ Unit"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] leading-tight">
            🎙️ Góc Luyện Nói &amp; Ghi âm (Speaking Studio)
          </h1>
          <p className="text-sm font-semibold text-[#64748B]">
            Nghe giọng chuẩn SGK, ghi âm cục bộ an toàn trên máy để nghe lại giọng mình &amp; thử thách đọc to!
          </p>
        </div>
      </div>

      <SpeakingStudioClient units={units} />
    </div>
  );
}
