'use client';

import React, { useState } from 'react';
import type { UnitData } from '@/types/schema';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { UnitMiniGamesHub } from './UnitMiniGamesHub';
import { cn } from '@/lib/cn';

export function GamesArcadeClient({ units }: { units: UnitData[] }) {
  const [selectedUnitId, setSelectedUnitId] = useState(units[0]?.id ?? 'unit-01');
  const currentUnit = units.find((u) => u.id === selectedUnitId) ?? units[0];

  if (!currentUnit) return null;

  return (
    <div className="space-y-4">
      <SurfaceCard className="p-4 space-y-2.5">
        <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B]">
          🎮 Chọn Unit con muốn chơi Mini-Game:
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {units.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setSelectedUnitId(u.id)}
              className={cn(
                'px-3.5 py-2 rounded-2xl border-2 font-display font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer transition-all',
                selectedUnitId === u.id
                  ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                  : 'bg-white text-[#475569] border-[#E6ECF5] hover:border-[#94A3B8]'
              )}
            >
              {u.icon} U{u.number}: {u.titleEn}
            </button>
          ))}
        </div>
      </SurfaceCard>

      <UnitMiniGamesHub
        key={currentUnit.id}
        items={currentUnit.vocab}
        unitLabel={`Unit ${currentUnit.number}: ${currentUnit.titleEn}`}
      />
    </div>
  );
}
