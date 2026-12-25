'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { UnitData } from '@/types/schema';
import { ClassroomModeStage } from '@/features/classroom/ClassroomModeStage';

type StageMode = 'vocab' | 'patterns' | 'roleplay' | 'phonics';
const VALID_MODES: readonly StageMode[] = ['vocab', 'patterns', 'roleplay', 'phonics'];

export function TeacherPresentClient({ unit }: { unit: UnitData }) {
  const router = useRouter();
  const [mode, setMode] = useState<StageMode>('vocab');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const qMode = new URLSearchParams(window.location.search).get('mode');
    if (qMode && (VALID_MODES as readonly string[]).includes(qMode)) {
      setMode(qMode as StageMode);
    }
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
      onClose={() => router.push('/teacher')}
    />
  );
}
