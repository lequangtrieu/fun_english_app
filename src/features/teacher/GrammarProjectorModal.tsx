'use client';

import React, { useEffect, useState } from 'react';
import { BookMarked, CheckCircle2, Eye, EyeOff, Shuffle, Sparkles, X } from 'lucide-react';
import type { CoreGrammarPoint, GradeGrammar, IrregularVerb } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { lockPageScroll } from '@/lib/ui/scrollLock';
import { cn } from '@/lib/cn';

const CARD_THEMES: Record<
  CoreGrammarPoint['color'],
  { border: string; badge: string; formulaBg: string }
> = {
  sky: {
    border: 'border-[#93C5FD]',
    badge: 'bg-[#EFF6FF] text-[#1D4ED8]',
    formulaBg: 'bg-[#F0F9FF] text-[#0369A1]',
  },
  amber: {
    border: 'border-[#FDE047]',
    badge: 'bg-[#FEFCE8] text-[#A16207]',
    formulaBg: 'bg-[#FFFBEB] text-[#92400E]',
  },
  meadow: {
    border: 'border-[#86EFAC]',
    badge: 'bg-[#ECFDDF] text-[#15803D]',
    formulaBg: 'bg-[#F0FDF4] text-[#166534]',
  },
  violet: {
    border: 'border-[#DDD6FE]',
    badge: 'bg-[#F5F3FF] text-[#6D28D9]',
    formulaBg: 'bg-[#FAF5FF] text-[#5B21B6]',
  },
};

export function GrammarProjectorModal({
  grammar,
  onClose,
}: {
  grammar: GradeGrammar;
  onClose: () => void;
}) {
  const hasVerbs = grammar.irregularVerbs.length > 0;
  const [tab, setTab] = useState<'tenses' | 'verbs'>('tenses');
  const [quizMode, setQuizMode] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [verbs, setVerbs] = useState<IrregularVerb[]>(grammar.irregularVerbs);

  useEffect(() => {
    setVerbs(grammar.irregularVerbs);
    setTab('tenses');
    setQuizMode(false);
    setRevealed({});
  }, [grammar]);

  useEffect(() => {
    const unlock = lockPageScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleShuffle = () => {
    audioManager.playSfx('pop');
    const copy = [...verbs];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setVerbs(copy);
    setRevealed({});
  };

  const toggleReveal = (v1: string) => {
    audioManager.playSfx('pop');
    setRevealed((prev) => ({ ...prev, [v1]: !prev[v1] }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={grammar.titleVi}
      className="fixed inset-0 z-50 bg-[#FFFDF7] flex flex-col overflow-hidden"
    >
      <header className="shrink-0 bg-white border-b-2 border-[#E6ECF5] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-2xl bg-[#EFF6FF] border-2 border-[#BAE6FD] text-[#0284C7] flex items-center justify-center">
            <BookMarked className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
              {grammar.titleVi}
            </h2>
            <p className="text-xs font-bold text-[#64748B] hidden sm:block">
              Chế độ Chiếu bảng cỡ lớn — nhấn ESC để đóng
            </p>
          </div>
        </div>

        {hasVerbs && (
          <div className="inline-flex bg-[#F1F5F9] p-1 rounded-2xl border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setTab('tenses')}
              className={cn(
                'min-h-[38px] px-4 rounded-xl font-display font-extrabold text-sm cursor-pointer transition-all',
                tab === 'tenses' ? 'bg-[#0284C7] text-white shadow-xs' : 'text-[#475569]'
              )}
            >
              {grammar.pointsTabLabelVi}
            </button>
            <button
              type="button"
              onClick={() => setTab('verbs')}
              className={cn(
                'min-h-[38px] px-4 rounded-xl font-display font-extrabold text-sm cursor-pointer transition-all',
                tab === 'verbs' ? 'bg-[#FF8A3D] text-white shadow-xs' : 'text-[#475569]'
              )}
            >
              {grammar.verbsTabLabelVi ?? `⚡ ${grammar.irregularVerbs.length} Động từ V1 → V2`}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="min-h-[38px] px-3.5 rounded-xl bg-[#FFF1F2] border-2 border-[#FECDD3] hover:bg-[#FFE4E6] text-[#BE123C] font-display font-extrabold text-sm inline-flex items-center gap-1 cursor-pointer"
        >
          <X className="w-4 h-4" /> Đóng
        </button>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-5 sm:py-6">
        {tab === 'tenses' || !hasVerbs ? (
          <div
            className={cn(
              'max-w-6xl mx-auto grid grid-cols-1 gap-4 sm:gap-5',
              grammar.points.length === 4 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
            )}
          >
            {grammar.points.map((t) => {
              const cardTheme = CARD_THEMES[t.color] ?? CARD_THEMES.sky;
              return (
                <section
                  key={t.id}
                  className={cn(
                    'rounded-3xl bg-white border-4 p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4',
                    cardTheme.border
                  )}
                >
                  <div className="space-y-3.5">
                    <span
                      className={cn(
                        'inline-block px-3.5 py-1 rounded-full font-display font-extrabold text-base',
                        cardTheme.badge
                      )}
                    >
                      {t.badgeVi}
                    </span>

                    <div className={cn('rounded-2xl p-4', cardTheme.formulaBg)}>
                      <p className="text-xs font-extrabold uppercase opacity-75 mb-1">Công thức</p>
                      <p className="font-display font-extrabold text-xl sm:text-2xl leading-snug" lang="en-GB">
                        {t.formulaEn}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-extrabold uppercase text-[#64748B] mb-1">
                        Dấu hiệu nhận biết
                      </p>
                      <p className="text-base sm:text-lg font-bold text-[#334155] italic" lang="en-GB">
                        {t.signalsEn}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3.5">
                      <p className="text-xs font-extrabold uppercase text-[#64748B] mb-1">Ví dụ</p>
                      <p className="font-display font-bold text-lg sm:text-xl text-[#0F172A]" lang="en-GB">
                        {t.exampleHtml.prefix}
                        <strong className="underline decoration-2 underline-offset-4 text-[#0284C7]">
                          {t.exampleHtml.bold1}
                        </strong>
                        {t.exampleHtml.mid}
                        {t.exampleHtml.bold2 && (
                          <strong className="underline decoration-2 underline-offset-4 text-[#15803D]">
                            {t.exampleHtml.bold2}
                          </strong>
                        )}
                        {t.exampleHtml.suffix}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base font-bold text-[#64748B] border-t border-[#F1F5F9] pt-3">
                    💡 {t.tipVi}
                  </p>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FF8A3D]" />
                {grammar.verbsTitleVi ?? `${verbs.length} Động từ Bất quy tắc (V1 → V2)`}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleShuffle}
                  className="min-h-[42px] px-3.5 rounded-2xl bg-white border-2 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-extrabold text-sm text-[#475569] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" /> Trộn thẻ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('pop');
                    setQuizMode((v) => !v);
                    setRevealed({});
                  }}
                  className={cn(
                    'min-h-[42px] px-4 rounded-2xl border-2 border-b-4 font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    quizMode
                      ? 'bg-[#FF8A3D] text-white border-[#E06B1F]'
                      : 'bg-[#FEFCE8] text-[#854D0E] border-[#FDE047]'
                  )}
                >
                  {quizMode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  {quizMode ? 'Hiện lại toàn bộ V2' : '⚡ Che cột V2 để đố lớp'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {verbs.map((item) => {
                const isHidden = quizMode && !revealed[item.v1];
                return (
                  <button
                    key={item.v1}
                    type="button"
                    onClick={() => (quizMode ? toggleReveal(item.v1) : undefined)}
                    className={cn(
                      'rounded-2xl border-2 p-4 text-left transition-all',
                      quizMode
                        ? 'cursor-pointer hover:border-[#FF8A3D] active:scale-[0.98]'
                        : 'cursor-default',
                      quizMode && revealed[item.v1]
                        ? 'bg-[#ECFDDF] border-[#58CC02]'
                        : 'bg-white border-[#E6ECF5]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display font-extrabold text-xl text-[#1E293B]" lang="en-GB">
                        {item.v1}
                      </span>
                      <span className="text-sm font-extrabold text-[#94A3B8]">→</span>
                      {isHidden ? (
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#FFF7ED] border border-dashed border-[#FB923C] text-sm font-extrabold text-[#C2410C]">
                          Mở V2?
                        </span>
                      ) : (
                        <span
                          className="font-display font-extrabold text-xl text-[#0284C7] inline-flex items-center gap-1"
                          lang="en-GB"
                        >
                          {item.v2}
                          {quizMode && revealed[item.v1] && (
                            <CheckCircle2 className="w-4 h-4 text-[#58CC02]" />
                          )}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#64748B] mt-1">{item.vi}</p>
                    <p className="text-xs font-extrabold text-[#94A3B8] mt-0.5">{item.unit}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
