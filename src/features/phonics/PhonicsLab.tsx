'use client';

import React, { useMemo, useState } from 'react';
import { AudioLines, CheckCircle2, Sparkles, Volume2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import type { PhonicsItem } from '@/types/schema';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { cn } from '@/lib/cn';

interface PhonicsLabProps {
  unitId: string;
  phonicsList: PhonicsItem[];
}

const TYPE_META: Record<
  PhonicsItem['type'],
  { badge: string; badgeClass: string; tipVi: string; iconLabel: string }
> = {
  word_stress: {
    badge: 'Lesson 3 • Trọng âm từ (Word Stress)',
    badgeClass: 'bg-[#FEFCE8] text-[#B45309] border-[#FDE68A]',
    tipVi: 'Mẹo: Âm tiết IN HOA có dấu sắc (ˈ) được đọc TO, CAO và RÕ hơn âm còn lại!',
    iconLabel: 'Trọng âm từ',
  },
  sentence_stress: {
    badge: 'Lesson 3 • Trọng âm câu (Sentence Stress)',
    badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    tipVi: 'Mẹo: Các từ mang nghĩa chính (từ để hỏi, động từ, danh từ) được đọc NHẤN MẠNH nổi bật!',
    iconLabel: 'Trọng âm câu',
  },
  intonation: {
    badge: 'Lesson 3 • Ngữ điệu câu (Intonation ↗ / ↘)',
    badgeClass: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
    tipVi: 'Mẹo: Câu hỏi Yes/No lên giọng cuối câu (↗), câu kể và câu hỏi Wh- xuống giọng (↘)!',
    iconLabel: 'Ngữ điệu ↗↘',
  },
};

/** Renders highlighted words/syllables or rising/falling arrows cleanly for kids */
function HighlightedPhonicsText({
  highlight,
  type,
}: {
  highlight: string;
  type: PhonicsItem['type'];
}) {
  if (type === 'intonation') {
    const isRising = highlight.includes('↗');
    const clean = highlight.replace(/[↗↘]/g, '').trim();
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
          {clean}
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full font-display font-extrabold text-sm border',
            isRising
              ? 'bg-[#ECFDDF] text-[#15803D] border-[#BBF7D0]'
              : 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
          )}
        >
          {isRising ? (
            <>
              <ArrowUpRight className="w-4 h-4" /> Lên giọng
            </>
          ) : (
            <>
              <ArrowDownRight className="w-4 h-4" /> Xuống giọng
            </>
          )}
        </span>
      </div>
    );
  }

  // Word Stress or Sentence Stress: highlight tokens containing uppercase stress / apostrophe
  const tokens = highlight.split(/\s+/);
  return (
    <p className="font-display font-bold text-lg sm:text-xl leading-snug text-[#334155] flex flex-wrap gap-x-1.5 gap-y-1">
      {tokens.map((tok, i) => {
        const isStressed = tok.startsWith("'") || /[A-Z]{2,}/.test(tok);
        if (!isStressed) {
          return <span key={i}>{tok}</span>;
        }
        return (
          <span
            key={i}
            className="px-1.5 py-0.5 rounded-lg bg-[#EFF6FF] text-[#0284C7] font-extrabold border border-[#BAE6FD]"
          >
            {tok.replace(/^'/, '')}
          </span>
        );
      })}
    </p>
  );
}

export function PhonicsLab({ unitId, phonicsList }: PhonicsLabProps) {
  const { recordUnitStation } = useProgressStore();
  const [listenedSet, setListenedSet] = useState<Record<string, boolean>>({});
  const [quizActive, setQuizActive] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);

  const primary = phonicsList[0];
  const allItems = useMemo(() => phonicsList.flatMap((p) => p.items), [phonicsList]);

  // Interactive Listen-and-Spot Mini Quiz (works for all 3 types!)
  const quizQuestions = useMemo(() => {
    if (!primary) return [];
    if (primary.type === 'intonation') {
      return primary.items.slice(0, 4).map((it, idx) => {
        const isRising = it.highlight.includes('↗');
        return {
          id: idx,
          audioUrl: it.audioUrl,
          prompt: it.text,
          questionVi: 'Nghe thật kỹ: Câu này LÊN giọng (↗) hay XUỐNG giọng (↘) ở cuối câu?',
          options: ['Lên giọng (↗ Rising)', 'Xuống giọng (↘ Falling)'],
          correctIndex: isRising ? 0 : 1,
          explainVi: isRising
            ? 'Đúng rồi! Đây là câu hỏi Yes/No nên lên giọng ở cuối câu (↗).'
            : 'Chuẩn xác! Câu kể hoặc câu hỏi Wh- luôn xuống giọng ở cuối câu (↘).',
        };
      });
    }
    return primary.items.slice(0, 4).map((it, idx) => {
      const distractors = primary.items
        .filter((_, j) => j !== idx)
        .slice(0, 2)
        .map((d) => d.text);
      const opts = [it.text, ...distractors];
      const rot = idx % opts.length;
      const rotated = [...opts.slice(rot), ...opts.slice(0, rot)];
      return {
        id: idx,
        audioUrl: it.audioUrl,
        prompt: 'Bấm loa để nghe rồi chọn đúng câu/từ con vừa nghe!',
        questionVi: 'Nghe giọng đọc chuẩn SGK và chọn câu/từ đúng nhé:',
        options: rotated,
        correctIndex: rotated.indexOf(it.text),
        explainVi: `Trong băng đọc: "${it.text}" (${it.highlight}).`,
      };
    });
  }, [primary]);

  const markListened = (key: string) => {
    setListenedSet((prev) => {
      const next = { ...prev, [key]: true };
      if (Object.keys(next).length >= Math.min(3, allItems.length)) {
        recordUnitStation(unitId, 'phonicsDone');
      }
      return next;
    });
  };

  if (!primary) {
    return null;
  }

  const currentQuiz = quizQuestions[quizIdx];
  const listenedCount = Object.keys(listenedSet).length;

  return (
    <div className="space-y-4">
      {phonicsList.map((ph) => {
        const meta = TYPE_META[ph.type];
        return (
          <SurfaceCard key={ph.id} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-display font-bold text-xs sm:text-sm border',
                    meta.badgeClass
                  )}
                >
                  <AudioLines className="w-4 h-4" /> {meta.badge}
                </span>
                <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
                  {ph.titleVi}
                </h3>
                <p className="text-sm sm:text-base font-semibold text-[#475569]">{ph.ruleVi}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E6ECF5] text-xs sm:text-sm font-bold text-[#475569]">
                <CheckCircle2
                  className={cn(
                    'w-4 h-4',
                    listenedCount >= Math.min(3, allItems.length)
                      ? 'text-[#58CC02]'
                      : 'text-[#94A3B8]'
                  )}
                />
                Đã nghe {listenedCount}/{allItems.length}
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#FEF08A] px-3.5 py-2.5 text-sm font-bold text-[#854D0E]">
              💡 {meta.tipVi}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ph.items.map((item, idx) => {
                const key = `${ph.id}-${idx}`;
                const heard = Boolean(listenedSet[key]);
                return (
                  <div
                    key={key}
                    onClick={() => {
                      markListened(key);
                      void audioManager.playClip(item.audioUrl, { fallbackText: item.text });
                    }}
                    className={cn(
                      'rounded-2xl border-2 p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer transition-all active:scale-[0.99]',
                      heard
                        ? 'bg-[#F7FEE7] border-[#86EFAC]'
                        : 'bg-[#F8FAFC] border-[#E6ECF5] hover:border-[#1CB0F6]'
                    )}
                  >
                    <div className="min-w-0 space-y-1">
                      <HighlightedPhonicsText highlight={item.highlight} type={ph.type} />
                      {ph.type !== 'intonation' && (
                        <p className="text-sm font-semibold text-[#64748B]">{item.text}</p>
                      )}
                    </div>
                    <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                      <AudioPlayButton
                        audioUrl={item.audioUrl}
                        fallbackText={item.text}
                        size="sm"
                        showSlow={false}
                        label="Nghe"
                        onPlayStart={() => markListened(key)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </SurfaceCard>
        );
      })}

      {/* Mini Interactive Listening Check */}
      <SurfaceCard className="border-[#1CB0F6]/50 bg-gradient-to-b from-white to-[#F0F9FF] space-y-4">
        {!quizActive ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-display font-bold text-xs sm:text-sm mb-1.5">
                <Sparkles className="w-4 h-4" /> Thử tài đôi tai ({quizQuestions.length} câu nhanh)
              </span>
              <h4 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
                🎧 Kiểm tra nhanh {TYPE_META[primary.type].iconLabel}
              </h4>
              <p className="text-sm font-semibold text-[#64748B]">
                Nghe giọng đọc chuẩn SGK và chọn nhanh đáp án đúng để hoàn thành trạm Lesson 3!
              </p>
            </div>
            <KidButton
              variant="primary"
              size="md"
              className="shrink-0"
              onClick={() => {
                audioManager.playSfx('pop');
                setQuizActive(true);
                setQuizIdx(0);
                setSelectedIdx(null);
                setQuizCorrect(0);
              }}
            >
              <Volume2 className="w-5 h-5" /> Thử ngay!
            </KidButton>
          </div>
        ) : quizIdx >= quizQuestions.length ? (
          <div className="text-center space-y-3 py-2">
            <div className="text-4xl">🎉</div>
            <h4 className="font-display font-extrabold text-xl text-[#1E293B]">
              Xuất sắc! Con đúng {quizCorrect}/{quizQuestions.length} câu!
            </h4>
            <p className="text-sm font-semibold text-[#64748B]">
              Trạm Lesson 3 ({TYPE_META[primary.type].iconLabel}) đã được đánh dấu hoàn thành!
            </p>
            <KidButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuizActive(false);
                setQuizIdx(0);
                setSelectedIdx(null);
              }}
            >
              Làm lại lần nữa
            </KidButton>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm text-[#1CB0F6]">
                Câu {quizIdx + 1} / {quizQuestions.length}
              </span>
              <button
                type="button"
                onClick={() => setQuizActive(false)}
                className="text-xs font-bold text-[#64748B] hover:text-[#1E293B] cursor-pointer"
              >
                Đóng
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-white border-2 border-[#E6ECF5] p-3.5">
              <AudioPlayButton
                audioUrl={currentQuiz.audioUrl}
                fallbackText={currentQuiz.prompt}
                size="md"
                showSlow={true}
                label="Nghe câu hỏi"
              />
              <div>
                <p className="font-display font-bold text-base text-[#1E293B]">
                  {currentQuiz.questionVi}
                </p>
                {primary.type === 'intonation' && (
                  <p className="text-sm font-bold text-[#1CB0F6] mt-0.5">{currentQuiz.prompt}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentQuiz.options.map((opt, idx) => {
                const answered = selectedIdx !== null;
                const isSelected = selectedIdx === idx;
                const isRight = idx === currentQuiz.correctIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setSelectedIdx(idx);
                      if (isRight) {
                        audioManager.playSfx('correct');
                        setQuizCorrect((c) => c + 1);
                      } else {
                        audioManager.playSfx('wrong');
                      }
                      if (quizIdx + 1 >= quizQuestions.length) {
                        recordUnitStation(unitId, 'phonicsDone');
                      }
                    }}
                    className={cn(
                      'min-h-[52px] px-4 py-3 rounded-2xl border-2 border-b-4 text-left font-display font-bold text-base transition-all cursor-pointer',
                      !answered &&
                        'bg-white border-[#E6ECF5] text-[#1E293B] hover:border-[#1CB0F6]',
                      answered &&
                        isRight &&
                        'bg-[#ECFDDF] border-[#58CC02] text-[#166534]',
                      answered &&
                        isSelected &&
                        !isRight &&
                        'bg-[#FFF1F2] border-[#FF5C6C] text-[#9F1239]',
                      answered && !isSelected && !isRight && 'bg-[#F8FAFC] border-[#E6ECF5] opacity-60'
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedIdx !== null && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white border-2 border-[#E6ECF5] p-3.5">
                <p className="text-sm font-bold text-[#334155]">
                  {selectedIdx === currentQuiz.correctIndex ? '✅ ' : '💡 '}
                  {currentQuiz.explainVi}
                </p>
                <KidButton
                  variant="primary"
                  size="sm"
                  className="shrink-0"
                  onClick={() => {
                    setQuizIdx((i) => i + 1);
                    setSelectedIdx(null);
                  }}
                >
                  {quizIdx + 1 >= quizQuestions.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
                </KidButton>
              </div>
            )}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
