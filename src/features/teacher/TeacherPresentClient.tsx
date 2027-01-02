'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { UnitData } from '@/types/schema';
import { ClassroomModeStage, type StageMode } from '@/features/classroom/ClassroomModeStage';

const VALID_MODES: readonly StageMode[] = ['vocab', 'theory', 'patterns', 'roleplay', 'quiz'];

export function TeacherPresentClient({ unit }: { unit: UnitData }) {
  const router = useRouter();
  const [mode, setMode] = useState<StageMode>('vocab');
  const [lesson, setLesson] = useState<1 | 2 | undefined>(undefined);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qMode = params.get('mode');
    if (qMode === 'phonics') {
      // Tương thích ngược link giáo án cũ ?mode=phonics -> mở chế độ Lý thuyết & Ghi vở
      setMode('theory');
    } else if (qMode && (VALID_MODES as readonly string[]).includes(qMode)) {
      setMode(qMode as StageMode);
    }
    const qLesson = params.get('lesson');
    setLesson(qLesson === '1' ? 1 : qLesson === '2' ? 2 : undefined);
    setReady(true);
  }, [unit.id]);

  if (!ready) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-display font-bold text-lg text-[#64748B]">
        Đang mở Chiếu bảng Pro — Unit {unit.number}: {unit.titleEn}...
      </div>
    );
  }

  return (
    <ClassroomModeStage
      unit={unit}
      initialMode={mode}
      initialLesson={lesson}
      onClose={() => router.push(`/teacher/${unit.grade}`)}
    />
  );
}
