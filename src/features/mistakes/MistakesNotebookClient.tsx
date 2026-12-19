'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, NotebookPen, Play, Sparkles, Trophy } from 'lucide-react';
import type { ExerciseItem, GradeId } from '@/types/schema';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ExerciseRunner } from '@/features/exercises/ExerciseRunner';

interface MistakesNotebookClientProps {
  grade: GradeId;
  exerciseCatalog: Record<string, ExerciseItem>;
  unitTitles: Record<string, { number: number; titleEn: string; icon: string }>;
}

export function MistakesNotebookClient({
  grade,
  exerciseCatalog,
  unitTitles,
}: MistakesNotebookClientProps) {
  const { progress } = useProgressStore();
  const [practiceList, setPracticeList] = useState<{ label: string; items: ExerciseItem[] } | null>(
    null
  );

  const unresolved = useMemo(
    () =>
      progress.mistakesBank
        .filter((m) => !m.resolved && Boolean(exerciseCatalog[m.questionId]))
        .sort((a, b) => b.wrongCount - a.wrongCount),
    [progress.mistakesBank, exerciseCatalog]
  );

  const resolvedCount = useMemo(
    () => progress.mistakesBank.filter((m) => m.resolved).length,
    [progress.mistakesBank]
  );

  const groupedByUnit = useMemo(() => {
    const map = new Map<string, Array<{ questionId: string; wrongCount: number; item: ExerciseItem }>>();
    for (const m of unresolved) {
      const item = exerciseCatalog[m.questionId];
      if (!item) continue;
      const key = item.unitRef || m.unitId;
      const list = map.get(key) ?? [];
      list.push({ questionId: m.questionId, wrongCount: m.wrongCount, item });
      map.set(key, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [unresolved, exerciseCatalog]);

  if (practiceList) {
    return (
      <ExerciseRunner
        unitId="mistakes-notebook"
        unitNumber={0}
        unitTitleEn={practiceList.label}
        tier="standard"
        exercises={practiceList.items}
        sessionLabel={practiceList.label}
        exitLabel="Quay lại Sổ tay Lỗi sai"
        skipUnitRecord={true}
        onExit={() => setPracticeList(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Status Banner */}
      <SurfaceCard className="bg-gradient-to-r from-[#FFF1F2] via-white to-[#ECFDDF] border-[#FECDD3] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#FECDD3] text-xs font-extrabold text-[#BE123C]">
              <NotebookPen className="w-3.5 h-3.5" /> Tự động gom lỗi từ Bài tập & Thi thử
            </div>
            <h2 className="font-display font-extrabold text-2xl text-[#1E293B]">
              {unresolved.length > 0
                ? `Còn ${unresolved.length} câu cần chinh phục lại!`
                : 'Sổ Lỗi Sai sạch bóng! Tuyệt vời! 🎉'}
            </h2>
            <p className="text-sm font-semibold text-[#475569]">
              Đã sửa thành công: <strong className="text-[#16A34A]">{resolvedCount} câu</strong>.
              Mỗi lần con làm đúng lại 1 câu, câu đó sẽ tự động được đánh dấu đã sửa!
            </p>
          </div>

          {unresolved.length > 0 && (
            <KidButton
              variant="coral"
              size="lg"
              className="shrink-0"
              onClick={() =>
                setPracticeList({
                  label: `Sửa ${Math.min(15, unresolved.length)} câu hay sai`,
                  items: unresolved.slice(0, 15).map((m) => exerciseCatalog[m.questionId]),
                })
              }
            >
              <Play className="w-5 h-5 fill-white" /> Luyện sửa ngay ({Math.min(15, unresolved.length)} câu)
            </KidButton>
          )}
        </div>
      </SurfaceCard>

      {/* Empty State */}
      {unresolved.length === 0 ? (
        <SurfaceCard className="text-center py-10 space-y-4">
          <div className="w-20 h-20 rounded-3xl bg-[#ECFDDF] border-2 border-[#86EFAC] flex items-center justify-center mx-auto">
            <Trophy className="w-10 h-10 text-[#16A34A]" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
              Chưa có câu nào bị sai!
            </h3>
            <p className="text-sm sm:text-base font-semibold text-[#64748B]">
              Khi con làm bài tập Unit, Ôn tập Học kỳ hoặc Thi thử, bất kỳ câu nào làm nhầm sẽ tự
              động được lưu vào đây để con ôn lại dễ dàng.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href={`/${grade}`}>
              <KidButton variant="primary" size="md">
                <Sparkles className="w-4 h-4" /> Học theo Unit
              </KidButton>
            </Link>
            <Link href={`/${grade}/exams`}>
              <KidButton variant="gold" size="md">
                Vào Phòng Thi thử 10đ
              </KidButton>
            </Link>
          </div>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groupedByUnit.map(([unitKey, list]) => {
            const info = unitTitles[unitKey];
            return (
              <SurfaceCard key={unitKey} className="space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-extrabold text-lg text-[#1E293B]">
                      {info ? `${info.icon} Unit ${info.number}: ${info.titleEn}` : unitKey}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#BE123C] font-display font-bold text-xs">
                      {list.length} câu
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-sm font-semibold text-[#475569]">
                    {list.slice(0, 4).map((entry) => (
                      <li
                        key={entry.questionId}
                        className="flex items-start justify-between gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 border border-[#E6ECF5]"
                      >
                        <span className="line-clamp-1">{entry.item.promptVi}</span>
                        <span className="text-xs font-extrabold text-[#EF4444] shrink-0">
                          Sai {entry.wrongCount}x
                        </span>
                      </li>
                    ))}
                    {list.length > 4 && (
                      <li className="text-xs font-bold text-[#64748B] pl-1">
                        ... và {list.length - 4} câu khác
                      </li>
                    )}
                  </ul>
                </div>

                <div className="flex gap-2 pt-1">
                  <KidButton
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() =>
                      setPracticeList({
                        label: info ? `Sửa lỗi Unit ${info.number}` : `Sửa lỗi ${unitKey}`,
                        items: list.map((x) => x.item),
                      })
                    }
                  >
                    <CheckCircle2 className="w-4 h-4" /> Ôn {list.length} câu này
                  </KidButton>
                  {info && (
                    <Link href={`/${grade}/unit/${unitKey}`}>
                      <KidButton variant="ghost" size="sm">
                        Mở Unit
                      </KidButton>
                    </Link>
                  )}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

