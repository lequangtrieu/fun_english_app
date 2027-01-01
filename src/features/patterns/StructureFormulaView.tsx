'use client';

import React from 'react';
import { cn } from '@/lib/cn';

export function Emphasis({ text, phrase }: { text: string; phrase?: string }) {
  if (!phrase) return <>{text}</>;
  const index = text.indexOf(phrase);
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <strong className="text-inherit underline decoration-2 underline-offset-4">{phrase}</strong>
      {text.slice(index + phrase.length)}
    </>
  );
}

function isSlotToken(raw: string): boolean {
  const s = raw.trim();
  if (!s) return false;
  if (/^\[.+\]$/.test(s)) return true;
  if (/[^\x00-\x7F]/.test(s)) return true;
  return /^(V|V-ing|V-ed|V1|V2|N|Adj|Adv)\b/i.test(s);
}

export type FormulaTextSize = 'sm' | 'md' | 'lg' | 'xl';

const FORMULA_TEXT_CLASSES: Record<FormulaTextSize, { base: string; pill: string }> = {
  sm: { base: 'text-lg', pill: 'text-[16px] px-2 py-0.5' },
  md: { base: 'text-2xl sm:text-3xl', pill: 'text-xl sm:text-2xl px-2.5 py-0.5' },
  lg: { base: 'text-3xl sm:text-4xl', pill: 'text-2xl sm:text-3xl px-3 py-1' },
  xl: { base: 'text-4xl sm:text-5xl', pill: 'text-3xl sm:text-4xl px-3.5 py-1' },
};

export function StructureFormula({
  text,
  role,
  size = 'sm',
}: {
  text: string;
  role: 'question' | 'answer';
  size?: FormulaTextSize;
}) {
  const sz = FORMULA_TEXT_CLASSES[size];
  const pillClass =
    role === 'question'
      ? 'bg-sky-100 text-sky-900 border-sky-200'
      : 'bg-orange-100 text-orange-900 border-orange-200';
  const baseClass = cn(
    'font-display font-bold leading-relaxed flex flex-wrap items-baseline gap-y-1',
    sz.base,
    role === 'question' ? 'text-sky-900' : 'text-orange-900'
  );

  // Cú pháp [nhãn] độc lập (dùng cho công thức phức tạp có dấu "/" hoặc sở hữu cách như It's [tên]'s.)
  if (/\[[^\]]+\]/.test(text)) {
    const segments = text.split(/(\[[^\]]+\])/g);
    return (
      <p className={baseClass}>
        {segments.map((seg, idx) => {
          if (!seg) return null;
          if (seg.startsWith('[') && seg.endsWith(']')) {
            return (
              <span
                key={idx}
                className={cn(
                  'mx-0.5 inline-block rounded-lg border leading-snug font-bold',
                  sz.pill,
                  pillClass
                )}
              >
                {seg.slice(1, -1)}
              </span>
            );
          }
          return <span key={idx}>{seg}</span>;
        })}
      </p>
    );
  }

  // Giữ nguyên cú pháp tách theo dấu "+" cho các Unit tiêu chuẩn
  const parts = text.split(/\s*\+\s*/);
  return (
    <p className={baseClass}>
      {parts.map((part, idx) => {
        if (idx === 0) return <span key={idx}>{part}</span>;
        const match = part.match(/^(.+?)([?.…\s]*)$/);
        const core = (match?.[1] ?? part).trim();
        const trail = match?.[2] ?? '';
        const cleanCore = core.replace(/^\[|\]$/g, '');
        return (
          <span key={idx} className="inline-flex items-baseline flex-wrap">
            <span className="mx-1 font-normal text-slate-400" aria-hidden="true">
              +
            </span>
            {isSlotToken(core) ? (
              <span
                className={cn(
                  'inline-block rounded-lg border leading-snug font-bold',
                  sz.pill,
                  pillClass
                )}
              >
                {cleanCore}
              </span>
            ) : (
              <span>{core}</span>
            )}
            {trail && <span>{trail}</span>}
          </span>
        );
      })}
    </p>
  );
}

const TIP_KEYWORD_REGEX =
  /([A-Za-z][A-Za-z' -]{0,20}\s*→\s*[A-Za-z][A-Za-z' -]{0,24}|(?<![\p{L}\p{N}_])(?:Thanks for your advice|main characters|a stomach ache|a sore throat|a toothache|a headache|116 Hoa Binh Street|Three times a week|Twice a week|Once a week|ground floor|first floor|second floor|third floor|Yes, we weren't|No, we weren't|Yes, they didn't|No, they didn't|Yes, I don't|No, I don't|Yes, I didn't|No, I didn't|No, I won't|Yes, I will|Yes, they did|Yes, we were|Yes, I do|Yes, I did|Every day|Could you|Can you|Did you|Will you|Were you|How did|How often|How far|Who are|Where are|Where's|What's|Because|They're|It's|He's|She's|I'm|I'd like|I think|I'll|We'll|shouldn't|should|doesn't|didn't|don't|won't|wasn't|weren't|would like|going to|want to|sometimes|usually|always|often|Once|Twice|kilometres|upstairs|downstairs|V-ing|V-ed|Whose|this|that|does|did|do|was|were|will|We|with)(?![\p{L}\p{N}_]))/gu;

export function StructureTip({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  for (const m of text.matchAll(TIP_KEYWORD_REGEX)) {
    const start = m.index ?? 0;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }
    nodes.push(
      <strong key={start} className="font-bold text-slate-900" lang="en-GB">
        {m[0]}
      </strong>
    );
    lastIndex = start + m[0].length;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return <p className={cn('pt-1 text-[17px] leading-snug text-slate-700', className)}>{nodes}</p>;
}
