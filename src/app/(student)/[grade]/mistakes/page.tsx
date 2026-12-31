import { notFound, redirect } from 'next/navigation';
import { getActiveGradeIds, isGradeActive } from '@/lib/content/loader';

export function generateStaticParams() {
  return getActiveGradeIds().map((grade) => ({ grade }));
}

export default async function MistakesPage({ params }: { params: Promise<{ grade: string }> }) {
  const { grade } = await params;
  if (!isGradeActive(grade)) notFound();
  redirect(`/${grade}`);
}
