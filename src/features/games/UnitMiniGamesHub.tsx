'use client';

import React, { useState } from 'react';
import { Gamepad2, Sparkles } from 'lucide-react';
import type { VocabItem } from '@/types/schema';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { MemoryMatchGame } from './MemoryMatchGame';
import { WordPopGame } from './WordPopGame';

interface UnitMiniGamesHubProps {
  items: VocabItem[];
  unitLabel: string;
}

export function UnitMiniGamesHub({ items, unitLabel }: UnitMiniGamesHubProps) {
  const [activeGame, setActiveGame] = useState<null | 'memory' | 'wordpop'>(null);

  if (activeGame === 'memory') {
    return (
      <MemoryMatchGame
        items={items}
        unitLabel={unitLabel}
        onBack={() => setActiveGame(null)}
      />
    );
  }

  if (activeGame === 'wordpop') {
    return (
      <WordPopGame
        items={items}
        unitLabel={unitLabel}
        onBack={() => setActiveGame(null)}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SurfaceCard className="border-[#1CB0F6]/50 bg-gradient-to-b from-white to-[#F0F9FF] flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] font-display font-bold text-xs">
            <Gamepad2 className="w-3.5 h-3.5" /> Mini-Game #1 • +15 Xu Đổi Quà
          </span>
          <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
            🃏 Lật thẻ Trí nhớ (Memory Match)
          </h3>
          <p className="text-sm sm:text-base font-semibold text-[#475569]">
            Lật ghép cặp <strong>Tranh minh họa ↔ Từ tiếng Anh</strong>. Ghép đúng là loa tự đọc
            phát âm chuẩn phòng thu SGK ngay!
          </p>
        </div>
        <KidButton variant="primary" size="lg" className="w-full" onClick={() => setActiveGame('memory')}>
          Chơi Lật thẻ ngay!
        </KidButton>
      </SurfaceCard>

      <SurfaceCard className="border-[#EC4899]/50 bg-gradient-to-b from-white to-[#FDF2F8] flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FCE7F3] text-[#BE185D] font-display font-bold text-xs">
            <Sparkles className="w-3.5 h-3.5" /> Mini-Game #2 • +15 Xu Đổi Quà
          </span>
          <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
            🫧 Bong bóng Từ vựng (Word Pop)
          </h3>
          <p className="text-sm sm:text-base font-semibold text-[#475569]">
            Nghe giọng chuẩn SGK rồi chạm làm vỡ quả bóng bay mang đúng từ vừa nghe! Không bị mất
            tim khi chạm nhầm.
          </p>
        </div>
        <KidButton variant="coral" size="lg" className="w-full" onClick={() => setActiveGame('wordpop')}>
          Bắn Bong bóng ngay!
        </KidButton>
      </SurfaceCard>
    </div>
  );
}
