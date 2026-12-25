import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { getActiveGradeIds, getAllExams, getAllReadyUnits, isGradeActive } from '@/lib/content/loader';
import { type ExerciseItem } from '@/types/schema';
import { MistakesNotebookClient } from '@/features/mistakes/MistakesNotebookClient';

export function generateStaticParams() {
  return getActiveGradeIds().map((grade) => ({ grade }));
}

export default async function MistakesPage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade } = await params;
  if (!isGradeActive(grade)) {
    notFound();
  }
  if (!FEATURE_FLAGS.student.mistakesHubCard) {
    redirect(`/${grade}`);
  }

  const units = getAllReadyUnits(grade);
  const exams = getAllExams(grade);
  const exerciseCatalog: Record<string, ExerciseItem> = {};
  const unitTitles: Record<string, { number: number; titleEn: string; icon: string }> = {};

  for (const u of units) {
    unitTitles[u.id] = { number: u.number, titleEn: u.titleEn, icon: u.icon };
    for (const ex of u.exercises) {
      exerciseCatalog[ex.id] = ex;
    }
  }
  // Include single-item practiceable questions from Mock Exams so exam mistakes can be retried here!
  for (const exam of exams) {
    for (const sec of exam.sections) {
      for (const task of sec.tasks) {
        for (const q of task.questions) {
          if (
            q.kind === 'listen_choose_picture' ||
            q.kind === 'listen_tick_cross' ||
            q.kind === 'picture_to_word' ||
            q.kind === 'word_spelling' ||
            q.kind === 'multiple_choice' ||
            q.kind === 'fill_in_blank' ||
            q.kind === 'reorder_words'
          ) {
            exerciseCatalog[q.id] = q;
          }
        }
      }
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/${grade}`}
          className="w-11 h-11 rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] flex items-center justify-center text-[#475569] shrink-0"
          aria-label="Quay lại bản đồ Unit"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] leading-tight">
            📓 Sổ tay Từ &amp; Câu hay sai
          </h1>
          <p className="text-sm font-semibold text-[#64748B]">
            Biến lỗi sai thành điểm 10! Làm đúng lại để xóa sạch sổ lỗi nhé.
          </p>
        </div>
      </div>

      <MistakesNotebookClient
        grade={grade}
        exerciseCatalog={exerciseCatalog}
        unitTitles={unitTitles}
      />
    </div>
  );
}
