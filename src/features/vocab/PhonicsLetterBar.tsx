'use client';

import React from 'react';
import { Volume2 } from 'lucide-react';
import type { PhonicsItem } from '@/types/schema';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { cn } from '@/lib/cn';

interface Props {
  phonics: PhonicsItem[];
  compact?: boolean;
  onPlayStart?: () => void;
}

/**
 * Thanh Âm chữ cái gọn (Phonics Letter Bar) dành riêng cho nhóm Lớp 1–2 (early_primary).
 * Hiển thị khi Unit có mục phonics với type === 'letter_sound' và phát trực tiếp audio phòng thu SGK.
 */
export function PhonicsLetterBar({ phonics, compact = false, onPlayStart }: Props) {
  const letterPacks = phonics.filter((p) => p.type === 'letter_sound' && p.items.length > 0);
  if (letterPacks.length === 0) return null;

  const pack = letterPacks[0];

  return (
    <div
      className={cn(
        'rounded-3xl bg-gradient-to-r from-[#FFF7ED] via-[#FEFCE8] to-[#F0F9FF] border-2 border-[#FDE68A] shadow-sm',
        compact ? 'px-4 py-3' : 'p-4 sm:p-5'
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#FF8A3D] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Volume2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
              {pack.titleVi}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#64748B]">{pack.ruleVi}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {pack.items.map((it, idx) => (
            <div
              key={`${pack.id}-${idx}`}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-white border-2 border-[#FED7AA] px-3 py-2 shadow-xs"
            >
              <div className="leading-tight">
                <span className="font-display font-extrabold text-lg sm:text-xl text-[#EA580C]" lang="en-GB">
                  {it.text}
                </span>
                {it.ipa && (
                  <span className="ml-1.5 text-xs sm:text-sm font-bold text-[#64748B]">
                    {it.ipa}
                  </span>
                )}
              </div>
              {it.audioUrl && (
                <AudioPlayButton
                  audioUrl={it.audioUrl}
                  fallbackText={it.text}
                  size="sm"
                  showSlow={false}
                  onPlayStart={onPlayStart}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
