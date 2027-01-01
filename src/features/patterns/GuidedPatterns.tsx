'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, ChevronDown, Eye, MessageCircle, RefreshCw, Volume2 } from 'lucide-react';
import type { GuidedUnit, GuidedVerb, UnitData } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { cn } from '@/lib/cn';
import { LessonDialogue } from './LessonDialogue';
import { VerbList } from './VerbList';

const button =
  'inline-flex items-center justify-center gap-2 min-h-12 px-3 rounded-2xl font-display font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-blue-700';
const primary =
  button + ' bg-[#087fc0] hover:bg-sky-700 border-b-4 border-sky-800 text-white text-lg';

function Emphasis({ text, phrase }: { text: string; phrase?: string }) {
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

function StructureFormula({ text, role }: { text: string; role: 'question' | 'answer' }) {
  const pillClass =
    role === 'question'
      ? 'bg-sky-100 text-sky-900 border-sky-200'
      : 'bg-orange-100 text-orange-900 border-orange-200';
  const baseClass = cn(
    'font-display text-lg font-bold leading-relaxed flex flex-wrap items-baseline gap-y-1',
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
                  'mx-0.5 inline-block rounded-lg border px-2 py-0.5 text-[16px] leading-snug font-bold',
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

  // Giữ nguyên cú pháp tách theo dấu "+" cho 4 Unit đã duyệt (02, 11, 15, 17)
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
                  'inline-block rounded-lg border px-2 py-0.5 text-[16px] leading-snug font-bold',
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

function StructureTip({ text }: { text: string }) {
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
  return <p className="pt-1 text-[17px] leading-snug text-slate-700">{nodes}</p>;
}

function Speech({
  answer = false,
  text,
  translation,
  phrase,
  url,
}: {
  answer?: boolean;
  text: string;
  translation: string;
  phrase?: string;
  url: string;
}) {
  return (
    <button
      type="button"
      aria-label={(answer ? 'Nghe câu đáp: ' : 'Nghe câu mở đầu: ') + text}
      onClick={() => void audioManager.playClip(url)}
      className={cn(
        'w-full text-left flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:px-4 cursor-pointer transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-blue-700',
        answer
          ? 'bg-orange-50 hover:bg-orange-100/70 text-orange-900'
          : 'bg-sky-50 hover:bg-sky-100/70 text-sky-900'
      )}
    >
      <div className="flex-1 min-w-0">
        <p className="font-display text-xl font-semibold leading-snug sm:text-2xl" lang="en-GB">
          <Emphasis text={text} phrase={phrase} />
        </p>
        <p className="text-lg leading-snug text-slate-700">{translation}</p>
      </div>
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl bg-white shadow-sm"
      >
        <Volume2 />
      </span>
    </button>
  );
}

type Attempt = { index: number; shown: boolean };
const speakingLabel = 'Luyện nói';

export function GuidedPatterns({
  unit,
  guide,
  initialLesson,
}: {
  unit: UnitData;
  guide: GuidedUnit;
  initialLesson?: 1 | 2;
}) {
  const resolveLessonIndex = (l?: 1 | 2) => {
    if (!l) return 0;
    const found = unit.patterns.findIndex((p) => p.lesson === l);
    return found >= 0 ? found : 0;
  };
  const [lesson, setLesson] = useState(() => resolveLessonIndex(initialLesson));
  const [selected, setSelected] = useState(0);
  const [structureOpen, setStructureOpen] = useState(true);
  const [verbsOpen, setVerbsOpen] = useState(false);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [speakingQueue, setSpeakingQueue] = useState<number[]>([]);
  const [explored, setExplored] = useState<Record<string, boolean>>({});
  const record = useProgressStore((s) => s.recordUnitStation);
  const stage = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!initialLesson) return;
    const found = unit.patterns.findIndex((p) => p.lesson === initialLesson);
    if (found >= 0) {
      audioManager.stop();
      setAttempt(null);
      setSpeakingQueue([]);
      setStructureOpen(true);
      setVerbsOpen(false);
      setSelected(0);
      setLesson(found);
    }
  }, [unit.id, unit.patterns, initialLesson]);

  const pattern = unit.patterns[lesson];
  const info = guide.lessons[pattern.id];
  const speakRole = info.speakRole ?? 'answer';
  const options = pattern.slots[0].options;
  const index = attempt?.index ?? selected;
  const item = options[index];
  const detail = info.choices[item.id];
  const hidden = Boolean(attempt && !attempt.shown);
  const image = (i: number) => getMediaUrl(options[i].imageUrl!);

  const lessonVerbs: GuidedVerb[] = [];
  if (detail.verb) lessonVerbs.push(detail.verb);
  for (const opt of options) {
    if (opt.id === item.id) continue;
    const v = info.choices[opt.id]?.verb;
    if (v) lessonVerbs.push(v);
  }
  const hasVerbs = lessonVerbs.length > 0;

  // Tải trước audio 4 tranh của Lesson hiện tại để phản hồi tức thì trên 4G
  useEffect(() => {
    for (const opt of options) {
      audioManager.preload(opt.questionAudioUrl);
      audioManager.preload(opt.audioUrl);
    }
  }, [options]);

  useEffect(() => () => audioManager.stop(), []);

  function markPatternsDoneOnce() {
    if (!useProgressStore.getState().progress.unitProgress[unit.id]?.patternsDone) {
      record(unit.id, 'patternsDone');
    }
  }

  function chooseLesson(i: number) {
    audioManager.stop();
    setAttempt(null);
    setSpeakingQueue([]);
    setStructureOpen(true);
    setVerbsOpen(false);
    setSelected(0);
    setLesson(i);
  }

  function selectOption(i: number) {
    setSelected(i);
    const opt = options[i];
    void audioManager.playClip(opt.questionAudioUrl!);
    const key = `${pattern.id}:${opt.id}`;
    const nextExplored = { ...explored, [key]: true };
    setExplored(nextExplored);
    const lessonExploredCount = options.filter((o) => nextExplored[`${pattern.id}:${o.id}`]).length;
    if (lessonExploredCount >= options.length) {
      markPatternsDoneOnce();
    }
  }

  function tryNext() {
    audioManager.stop();
    let pool = speakingQueue.filter((i) => i !== index && i < options.length);
    if (pool.length === 0) {
      pool = options.map((_, i) => i).filter((i) => i !== index);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    }
    const [next, ...rest] = pool;
    setSpeakingQueue(rest);
    setAttempt({ index: next, shown: false });
    if (speakRole === 'answer' && options[next].questionAudioUrl) {
      void audioManager.playClip(options[next].questionAudioUrl!);
    }
    requestAnimationFrame(() => stage.current?.scrollIntoView({ block: 'start' }));
  }

  return (
    <div className="space-y-4" data-speaking={attempt ? 'true' : undefined}>
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-orange-50 p-1.5 border border-orange-200">
        {unit.patterns.map((p, i) => (
          <button
            type="button"
            key={p.id}
            aria-pressed={lesson === i}
            onClick={() => chooseLesson(i)}
            className={cn(
              button,
              'text-lg',
              lesson === i
                ? 'bg-orange-500 text-white border-b-4 border-orange-600'
                : 'text-orange-900 hover:bg-white'
            )}
          >
            Lesson {p.lesson}
          </button>
        ))}
      </div>

      <section
        ref={stage}
        className="scroll-mt-24 rounded-3xl border-2 border-slate-200 bg-white p-3.5 sm:p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-lg sm:text-[22px] font-bold text-slate-800 leading-snug min-w-0">
            {attempt ? speakingLabel : info.title}
          </h2>
          {attempt ? (
            <button
              type="button"
              className={cn(button, 'shrink-0 text-sm sm:text-base text-sky-800 bg-sky-50 px-2.5')}
              onClick={() => {
                audioManager.stop();
                setAttempt(null);
                setSpeakingQueue([]);
              }}
            >
              <ArrowLeft size={18} /> Về bài học
            </button>
          ) : (
            <button
              type="button"
              className={cn(button, 'shrink-0 text-sm sm:text-base text-sky-800 bg-sky-50 px-2.5')}
              aria-expanded={structureOpen}
              onClick={() => setStructureOpen(!structureOpen)}
            >
              {structureOpen ? 'Thu gọn' : 'Cấu trúc'}
              <ChevronDown
                size={18}
                className={cn('transition-transform', structureOpen && 'rotate-180')}
              />
            </button>
          )}
        </div>

        {!attempt && structureOpen && (
          <div className="mb-3.5 space-y-1.5 rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 sm:p-4">
            <StructureFormula text={info.question} role="question" />
            <StructureFormula text={info.answer} role="answer" />
            <StructureTip text={info.tip} />
            {detail.verb && (
              <p className="pt-0.5 text-lg font-bold text-teal-800" lang="en-GB">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-100/80 px-2 py-0.5">
                  {detail.verb.base} <span aria-hidden="true">→</span> {detail.verb.past}
                </span>
              </p>
            )}
          </div>
        )}

        <div className="grid items-center gap-4 lg:grid-cols-[2fr_3fr]">
          {attempt ? (
            <div className="mx-auto w-full max-w-[320px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="w-full rounded-2xl aspect-[3/2] object-cover"
                src={image(index)}
                alt={'Tranh luyện nói ' + (index + 1)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-4 lg:grid-cols-2 gap-1.5 sm:gap-3">
              {options.map((opt, i) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={info.choices[opt.id].labelVi}
                  aria-pressed={index === i}
                  onClick={() => selectOption(i)}
                  className={cn(
                    'relative cursor-pointer rounded-2xl min-h-12 overflow-hidden border-[3px] p-0.5',
                    i === index ? 'border-sky-500' : 'border-slate-100 hover:border-sky-200'
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image(i)}
                    alt=""
                    className="aspect-square sm:aspect-[3/2] rounded-xl object-cover w-full"
                  />
                  {index === i && (
                    <span className="absolute bottom-0 right-0 rounded-tl-xl bg-sky-600 p-1 text-white">
                      <Check size={16} strokeWidth={3} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3" aria-live="polite">
            {hidden && speakRole === 'question' ? (
              <div className="rounded-2xl bg-amber-50 px-4 py-3 text-lg text-amber-900">
                {detail.speakingCueVi}
              </div>
            ) : (
              <>
                <Speech
                  text={item.questionEn!}
                  translation={detail.questionVi}
                  phrase={detail.questionHighlight}
                  url={item.questionAudioUrl!}
                />
                {hidden ? (
                  <div className="rounded-2xl bg-amber-50 px-4 py-3 text-lg text-amber-900">
                    {detail.speakingCueVi}
                  </div>
                ) : (
                  <Speech
                    answer
                    text={item.answerEn!}
                    translation={detail.answerVi}
                    phrase={detail.answerHighlight}
                    url={item.audioUrl!}
                  />
                )}
              </>
            )}

            {attempt ? (
              hidden ? (
                <button
                  type="button"
                  className={cn(primary, 'w-full')}
                  onClick={() => {
                    const revealUrl =
                      speakRole === 'question' ? item.questionAudioUrl : item.audioUrl;
                    audioManager.stop();
                    setAttempt({ ...attempt, shown: true });
                    markPatternsDoneOnce();
                    if (revealUrl) {
                      void audioManager.playClip(revealUrl);
                    }
                  }}
                >
                  <Eye size={21} /> Xem mẫu
                </button>
              ) : (
                <button type="button" className={cn(primary, 'w-full')} onClick={tryNext}>
                  <RefreshCw size={20} /> Thử tiếp
                </button>
              )
            ) : hasVerbs ? (
              <div className="grid grid-cols-2 gap-2 [&>button]:px-1">
                <button
                  type="button"
                  className={cn(button, 'bg-teal-50 text-teal-800')}
                  aria-expanded={verbsOpen}
                  onClick={() => setVerbsOpen(!verbsOpen)}
                >
                  <BookOpen className="hidden sm:block" size={18} /> Động từ trong bài
                </button>
                <button type="button" className={primary} onClick={tryNext}>
                  <MessageCircle className="hidden sm:block" size={20} /> {speakingLabel}
                </button>
              </div>
            ) : (
              <button type="button" className={cn(primary, 'w-full')} onClick={tryNext}>
                <MessageCircle size={20} /> {speakingLabel}
              </button>
            )}
          </div>
        </div>

        {!attempt && hasVerbs && verbsOpen && (
          <div className="mt-3 rounded-2xl bg-teal-50 px-4 pt-3">
            <h3 className="font-display font-bold text-teal-900 text-lg">
              Động từ gốc → Dạng quá khứ
            </h3>
            <VerbList entries={lessonVerbs} />
            <button
              type="button"
              className={cn(button, 'w-full text-teal-900')}
              onClick={() => setVerbsOpen(false)}
            >
              Đóng sổ tay
            </button>
          </div>
        )}
      </section>

      {!attempt && (
        <div className="[&_button]:min-h-12 [&_p]:text-lg">
          <LessonDialogue pattern={pattern} />
        </div>
      )}
    </div>
  );
}
