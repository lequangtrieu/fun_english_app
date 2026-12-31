'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, ChevronDown, Eye, MessageCircle, RefreshCw, Volume2 } from 'lucide-react';
import type { GuidedUnit, GuidedVerb, UnitData } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { cn } from '@/lib/cn';
import { LessonDialogue } from './SentenceBuilder';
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
    <div
      className={cn(
        'flex items-center gap-2 rounded-2xl px-3 py-2.5 sm:px-4',
        answer ? 'bg-orange-50 text-orange-900' : 'bg-sky-50 text-sky-900'
      )}
    >
      <div className="flex-1 min-w-0">
        <p className="font-display text-xl font-semibold leading-snug sm:text-2xl" lang="en-GB">
          <Emphasis text={text} phrase={phrase} />
        </p>
        <p className="text-lg leading-snug text-slate-700">{translation}</p>
      </div>
      <button
        type="button"
        className={cn(button, 'w-12 shrink-0 bg-white shadow-sm hover:shadow-md')}
        aria-label={answer ? 'Nghe câu đáp' : 'Nghe câu mở đầu'}
        onClick={() => void audioManager.playClip(url)}
      >
        <Volume2 aria-hidden="true" />
      </button>
    </div>
  );
}

type Attempt = { index: number; shown: boolean };
const speakingLabel = 'Luyện nói';

export function GuidedPatterns({ unit, guide }: { unit: UnitData; guide: GuidedUnit }) {
  const [lesson, setLesson] = useState(0);
  const [selected, setSelected] = useState(0);
  const [structureOpen, setStructureOpen] = useState(false);
  const [verbsOpen, setVerbsOpen] = useState(false);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [speakingQueue, setSpeakingQueue] = useState<number[]>([]);
  const [explored, setExplored] = useState<Record<string, boolean>>({});
  const record = useProgressStore((s) => s.recordUnitStation);
  const stage = useRef<HTMLElement>(null);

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
    setStructureOpen(false);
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
        <div className="flex flex-wrap items-center justify-between gap-1 mb-3">
          <h2 className="font-display text-[22px] font-bold text-slate-800 leading-tight">
            {attempt ? speakingLabel : info.title}
          </h2>
          {attempt ? (
            <button
              type="button"
              className={cn(button, 'text-sky-800 bg-sky-50')}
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
              className={cn(button, 'text-sky-800 bg-sky-50')}
              aria-expanded={structureOpen}
              onClick={() => setStructureOpen(!structureOpen)}
            >
              {structureOpen ? 'Thu cấu trúc' : 'Xem cấu trúc'}{' '}
              <ChevronDown size={18} className={structureOpen ? 'rotate-180' : ''} />
            </button>
          )}
        </div>

        {!attempt && structureOpen && (
          <div className="mb-4 space-y-1 rounded-2xl bg-amber-50 p-4 text-lg leading-snug">
            <p className="font-bold text-sky-900">{info.question}</p>
            <p className="font-bold text-orange-900">{info.answer}</p>
            <p className="pt-1 text-slate-700">{info.tip}</p>
            {detail.verb && (
              <p className="font-bold text-teal-800" lang="en-GB">
                {detail.verb.base} → {detail.verb.past}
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
                    audioManager.stop();
                    setAttempt({ ...attempt, shown: true });
                    markPatternsDoneOnce();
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
