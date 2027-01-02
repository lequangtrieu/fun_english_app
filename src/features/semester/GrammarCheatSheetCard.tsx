'use client';

import React, { useState } from 'react';
import { BookMarked, Eye, EyeOff, Sparkles, CheckCircle2 } from 'lucide-react';
import type { CoreGrammarPoint, GradeGrammar } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { cn } from '@/lib/cn';

const POINT_THEMES: Record<
  CoreGrammarPoint['color'],
  { border: string; badge: string }
> = {
  sky: { border: 'border-[#BFDBFE]', badge: 'bg-[#EFF6FF] text-[#1D4ED8]' },
  amber: { border: 'border-[#FDE047]', badge: 'bg-[#FEFCE8] text-[#A16207]' },
  meadow: { border: 'border-[#BBF7D0]', badge: 'bg-[#ECFDDF] text-[#15803D]' },
  violet: { border: 'border-[#DDD6FE]', badge: 'bg-[#F5F3FF] text-[#6D28D9]' },
};

export function GrammarCheatSheetCard({ grammar }: { grammar: GradeGrammar }) {
  const [quizMode, setQuizMode] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const toggleReveal = (v1: string) => {
    audioManager.playSfx('pop');
    setRevealed((prev) => ({ ...prev, [v1]: !prev[v1] }));
  };

  return (
    <div className="space-y-5">
      {/* Part 1: Grade Core Grammar Points */}
      <SurfaceCard className="space-y-4 border-[#1CB0F6]/40 bg-gradient-to-br from-[#F0F9FF] via-white to-[#FEFCE8]">
        <div className="flex items-center gap-2">
          <BookMarked className="w-5 h-5 text-[#0284C7]" />
          <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
            {grammar.pointsTitleVi}
          </h3>
        </div>

        <div
          className={cn(
            'grid grid-cols-1 gap-3',
            grammar.points.length === 4 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          )}
        >
          {grammar.points.map((pt) => {
            const theme = POINT_THEMES[pt.color] ?? POINT_THEMES.sky;
            return (
              <div
                key={pt.id}
                className={cn('rounded-2xl bg-white border-2 p-3.5 space-y-1.5', theme.border)}
              >
                <span
                  className={cn(
                    'inline-block px-2.5 py-0.5 rounded-full font-display font-extrabold text-xs',
                    theme.badge
                  )}
                >
                  {pt.badgeVi}
                </span>
                <p className="text-xs font-extrabold text-[#334155]" lang="en-GB">
                  {pt.formulaEn}
                </p>
                <p className="text-xs font-semibold text-[#64748B]">
                  Dấu hiệu: <em lang="en-GB">{pt.signalsEn}</em>.
                </p>
                <p className="text-xs font-bold text-[#0F172A] bg-[#F8FAFC] rounded-lg px-2 py-1" lang="en-GB">
                  VD: {pt.exampleHtml.prefix}
                  <strong>{pt.exampleHtml.bold1}</strong>
                  {pt.exampleHtml.mid}
                  {pt.exampleHtml.bold2 && <strong>{pt.exampleHtml.bold2}</strong>}
                  {pt.exampleHtml.suffix}
                </p>
              </div>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Part 2: Optional Irregular Verbs V1 -> V2 with Flashcard Quiz Toggle */}
      {grammar.irregularVerbs.length > 0 && (
        <SurfaceCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-[#FF8A3D]" />
                {grammar.verbsTitleVi ?? `${grammar.irregularVerbs.length} Động từ Bất quy tắc (V1 → V2)`}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
                {grammar.verbsSubtitleVi ??
                  'Bật chế độ Che cột V2 để bé tự nhẩm quá khứ rồi chạm từng thẻ kiểm tra siêu nhanh!'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('pop');
                setQuizMode((v) => !v);
                setRevealed({});
              }}
              className={cn(
                'min-h-[42px] px-4 rounded-2xl border-2 border-b-4 font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all',
                quizMode
                  ? 'bg-[#FF8A3D] text-white border-[#E06B1F]'
                  : 'bg-[#FEFCE8] text-[#854D0E] border-[#FDE047]'
              )}
            >
              {quizMode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {quizMode ? 'Hiện lại toàn bộ V2' : '⚡ Che cột V2 để tự kiểm tra'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {grammar.irregularVerbs.map((item) => {
              const isHidden = quizMode && !revealed[item.v1];
              return (
                <button
                  key={item.v1}
                  type="button"
                  onClick={() => (quizMode ? toggleReveal(item.v1) : undefined)}
                  className={cn(
                    'rounded-2xl border-2 p-3 text-left transition-all',
                    quizMode
                      ? 'cursor-pointer hover:border-[#FF8A3D] active:scale-[0.98]'
                      : 'cursor-default',
                    quizMode && revealed[item.v1]
                      ? 'bg-[#ECFDDF] border-[#58CC02]'
                      : 'bg-white border-[#E6ECF5]'
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display font-extrabold text-base text-[#1E293B]" lang="en-GB">
                      {item.v1}
                    </span>
                    <span className="text-xs font-extrabold text-[#94A3B8]">→</span>
                    {isHidden ? (
                      <span className="px-2 py-0.5 rounded-lg bg-[#FFF7ED] border border-dashed border-[#FB923C] text-xs font-extrabold text-[#C2410C]">
                        Chạm lật?
                      </span>
                    ) : (
                      <span
                        className="font-display font-extrabold text-base text-[#0284C7] inline-flex items-center gap-1"
                        lang="en-GB"
                      >
                        {item.v2}
                        {quizMode && revealed[item.v1] && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#58CC02]" />
                        )}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-[#64748B] mt-1 truncate">{item.vi}</p>
                  <p className="text-[10px] font-extrabold text-[#94A3B8] mt-0.5">{item.unit}</p>
                </button>
              );
            })}
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
