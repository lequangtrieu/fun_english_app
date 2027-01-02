'use client';

import React, { useState } from 'react';
import type { MockExamData, UnitData } from '@/types/schema';
import { CLASSROOM_GAMES } from './registry';
import { cn } from '@/lib/cn';

interface TeacherGamesHubProps {
  unit: UnitData;
  allUnits: readonly UnitData[];
  examPapers?: readonly MockExamData[];
  keyboardDisabled?: boolean;
  onOpenNamePicker?: () => void;
}

export function TeacherGamesHub({
  unit,
  allUnits,
  examPapers = [],
  keyboardDisabled = false,
  onOpenNamePicker,
}: TeacherGamesHubProps) {
  const [activeGameId, setActiveGameId] = useState<string>(CLASSROOM_GAMES[0]?.id ?? 'mystery-box');
  const activeGame =
    CLASSROOM_GAMES.find((g) => g.id === activeGameId) ?? CLASSROOM_GAMES[0];

  if (!activeGame) return null;
  const ActiveComponent = activeGame.Component;

  return (
    <div className="space-y-3.5">
      {/* Chỉ hiện thanh chọn game khi kho có >= 2 trò chơi để giữ 0 click thừa khi mới có 1 game */}
      {CLASSROOM_GAMES.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border-2 border-[#E6ECF5]">
          {CLASSROOM_GAMES.map((game) => {
            const isActive = game.id === activeGame.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => setActiveGameId(game.id)}
                className={cn(
                  'min-h-[42px] px-4 py-1.5 rounded-xl font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all',
                  isActive
                    ? 'bg-[#FF8A3D] text-white shadow-xs'
                    : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#FFF7ED] hover:text-[#C2410C]'
                )}
                title={game.subtitleVi}
              >
                <span>{game.emoji}</span>
                <span>{game.shortLabelVi}</span>
              </button>
            );
          })}
        </div>
      )}

      <ActiveComponent
        key={`${activeGame.id}-${unit.id}`}
        unit={unit}
        allUnits={allUnits}
        examPapers={examPapers}
        keyboardDisabled={keyboardDisabled}
        onOpenNamePicker={onOpenNamePicker}
      />
    </div>
  );
}
