'use client';

import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Flame, RotateCcw, Share2, Trophy, X } from 'lucide-react';
import type { ExerciseItem, GradeId } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { getTT27Encouragement } from '@/lib/scoring/normalize';
import { lockPageScroll } from '@/lib/ui/scrollLock';
import { KidButton } from '@/components/ui/KidButton';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StarRating } from '@/components/ui/StarRating';
import { BottomFeedbackSheet } from '@/components/feedback/BottomFeedbackSheet';
import { PraiseCardModal } from '@/features/gamification/PraiseCardModal';
import { ListenChoosePictureView } from './types/ListenChoosePictureView';
import { ListenTickCrossView } from './types/ListenTickCrossView';
import { PictureToWordView } from './types/PictureToWordView';
import { MatchPairsView } from './types/MatchPairsView';
import { WordSpellingView } from './types/WordSpellingView';
import { FillInBlankView } from './types/FillInBlankView';
import { ReorderWordsView } from './types/ReorderWordsView';
import { MultipleChoiceView } from './types/MultipleChoiceView';

interface ExerciseRunnerProps {
  grade: GradeId;
  unitId: string;
  unitNumber: number;
  unitTitleEn: string;
  tier: 'standard' | 'advance';
  exercises: ExerciseItem[];
  onExit: () => void;
  sessionLabel?: string;
  exitLabel?: string;
  skipUnitRecord?: boolean;
}

const PRAISE_TITLES = [
  'Tuyệt vời! 🌟',
  'Chính xác rồi! 🎉',
  'Giỏi lắm con ơi! 👏',
  'Đúng 100% luôn! 🚀',
];

export function ExerciseRunner({
  grade,
  unitId,
  unitNumber,
  unitTitleEn,
  tier,
  exercises,
  onExit,
  sessionLabel,
  exitLabel,
  skipUnitRecord = false,
}: ExerciseRunnerProps) {
  const { recordPracticeResult, recordMistake, resolveMistake } = useProgressStore();

  // Queue starts with original exercises; missed questions are gently re-queued once at the end!
  const [queue, setQueue] = useState<Array<{ item: ExerciseItem; isRetry: boolean; instanceKey: string }>>(() =>
    exercises.map((item, idx) => ({ item, isRetry: false, instanceKey: `${item.id}-run-${idx}` }))
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'wrong';
    title: string;
    explanationVi: string;
    correctAnswerText?: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(1);
  const [showPraiseModal, setShowPraiseModal] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const currentEntry = queue[currentIdx];

  useEffect(() => {
    if (!showExitConfirm) return;
    const unlock = lockPageScroll();
    return () => unlock();
  }, [showExitConfirm]);

  // Preload audio for current & next exercise so tapping play is instant on 4G
  useEffect(() => {
    const curr = queue[currentIdx]?.item;
    const next = queue[currentIdx + 1]?.item;
    if (curr && 'audioUrl' in curr && curr.audioUrl) audioManager.preload(curr.audioUrl);
    if (next && 'audioUrl' in next && next.audioUrl) audioManager.preload(next.audioUrl);
  }, [currentIdx, queue]);
  const totalBase = Math.max(1, exercises.length);
  const progressPct = finished ? 100 : Math.round((currentIdx / Math.max(1, queue.length)) * 100);

  const scorePercent = useMemo(
    () => Math.round((firstTryCorrect / totalBase) * 100),
    [firstTryCorrect, totalBase]
  );

  const handleAnswer = (isCorrect: boolean, correctAnswerText: string) => {
    if (!currentEntry || feedback) return;
    const { item, isRetry } = currentEntry;

    if (isCorrect) {
      audioManager.playSfx('correct');
      if (!isRetry) {
        setFirstTryCorrect((c) => c + 1);
      }
      resolveMistake(item.id);
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setFeedback({
        status: 'correct',
        title: PRAISE_TITLES[nextCombo % PRAISE_TITLES.length],
        explanationVi: item.explanationVi,
      });
    } else {
      audioManager.playSfx('wrong');
      setCombo(0);
      recordMistake(item.id, item.unitRef || unitId, grade);
      // Gentle mastery loop: re-queue missed item once so student practices it again!
      if (!isRetry) {
        setQueue((prev) => [
          ...prev,
          { item, isRetry: true, instanceKey: `${item.id}-retry-${prev.length}` },
        ]);
      }
      setFeedback({
        status: 'wrong',
        title: 'Gần đúng rồi! Cùng xem mẹo nhé 💡',
        explanationVi: item.explanationVi,
        correctAnswerText,
      });
    }
  };

  const handleContinue = () => {
    setFeedback(null);
    if (currentIdx + 1 >= queue.length) {
      const finalPct = Math.round((firstTryCorrect / totalBase) * 100);
      const stars: 1 | 2 | 3 = skipUnitRecord
        ? finalPct >= 90
          ? 3
          : finalPct >= 70
            ? 2
            : 1
        : recordPracticeResult(grade, unitId, tier, finalPct);
      setEarnedStars(stars);
      setFinished(true);
      audioManager.playSfx('celebrate');
      void confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.65 },
      });
    } else {
      setCurrentIdx((i) => i + 1);
    }
  };

  const handleRestart = () => {
    setQueue(
      exercises.map((item, idx) => ({ item, isRetry: false, instanceKey: `${item.id}-r2-${idx}` }))
    );
    setCurrentIdx(0);
    setFirstTryCorrect(0);
    setCombo(0);
    setFeedback(null);
    setFinished(false);
  };

  if (finished) {
    const scoreOutOf10 = Math.round((scorePercent / 10) * 10) / 10;
    const tt27 = getTT27Encouragement(scoreOutOf10);

    return (
      <div className="max-w-xl mx-auto py-4">
        <SurfaceCard className="text-center space-y-6 p-6 sm:p-8 bg-gradient-to-b from-[#FFFDF7] to-[#EFF6FF]">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-[#FEFCE8] border-2 border-[#FDE047] mx-auto">
            <Trophy className="w-11 h-11 text-[#E0A800]" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-4 py-1 rounded-full bg-[#ECFDDF] text-[#166534] font-display font-bold text-sm">
              {tt27.labelVi}
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#1E293B]">
              {sessionLabel ? `Hoàn thành ${sessionLabel}!` : `Hoàn thành Unit ${unitNumber}!`}
            </h2>
            <p className="text-base sm:text-lg font-semibold text-[#475569]">{tt27.messageVi}</p>
          </div>

          <div className="flex justify-center">
            <StarRating earned={earnedStars} size="lg" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border-2 border-[#E6ECF5] p-4">
              <p className="text-sm font-bold text-[#64748B]">Đúng ngay lần đầu</p>
              <p className="font-display font-extrabold text-3xl text-[#58CC02] mt-1">
                {firstTryCorrect}/{totalBase}
              </p>
            </div>
            <div className="rounded-2xl bg-white border-2 border-[#E6ECF5] p-4">
              <p className="text-sm font-bold text-[#64748B]">Tỉ lệ chính xác</p>
              <p className="font-display font-extrabold text-3xl text-[#1CB0F6] mt-1">
                {scorePercent}%
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <KidButton
              variant="gold"
              size="lg"
              className="flex-1"
              onClick={() => setShowPraiseModal(true)}
            >
              <Share2 className="w-5 h-5" /> Phiếu khen gửi Zalo
            </KidButton>
            <KidButton variant="secondary" size="lg" onClick={handleRestart}>
              <RotateCcw className="w-5 h-5" /> Làm lại
            </KidButton>
          </div>

          <div>
            <KidButton variant="ghost" size="sm" onClick={onExit}>
              {exitLabel ?? `Quay về trang Unit ${unitNumber}`}
            </KidButton>
          </div>
        </SurfaceCard>

        {showPraiseModal && (
          <PraiseCardModal
            grade={grade}
            activityTitle={sessionLabel ?? `Unit ${unitNumber}: ${unitTitleEn}`}
            modeLabel={
              sessionLabel
                ? 'Ôn tập Tổng hợp'
                : tier === 'standard'
                  ? 'Bài tập Cơ bản'
                  : 'Bài tập Thử thách'
            }
            scoreText={`${scorePercent}% (${firstTryCorrect}/${totalBase} câu đúng)`}
            stars={earnedStars}
            badgeLabel={tt27.labelVi}
            onClose={() => setShowPraiseModal(false)}
          />
        )}
      </div>
    );
  }

  if (!currentEntry) return null;
  const { item, isRetry, instanceKey } = currentEntry;

  return (
    <div className="space-y-6 pb-36">
      {/* Top Distraction-Free Bar */}
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            if (currentIdx > 0 || Boolean(feedback)) {
              setShowExitConfirm(true);
            } else {
              audioManager.stop();
              onExit();
            }
          }}
          aria-label="Thoát bài tập"
          className="w-11 h-11 rounded-2xl border-2 border-[#E6ECF5] bg-white hover:bg-[#FFF0F2] hover:border-[#FF5C6C] flex items-center justify-center text-[#64748B] hover:text-[#FF5C6C] cursor-pointer shrink-0 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex-1">
          <ProgressBar value={progressPct} color="meadow" />
        </div>

        <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] font-display font-extrabold text-[#EA580C] shrink-0">
          <Flame className="w-5 h-5 fill-[#FF8A3D]" />
          <span>{combo}</span>
        </div>
      </div>

      {/* Question Card */}
      <SurfaceCard className="p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-display font-bold text-sm">
              Câu {currentIdx + 1}/{queue.length}
            </span>
            {isRetry && (
              <span className="px-3 py-1 rounded-full bg-[#FFF7ED] text-[#EA580C] font-display font-bold text-sm">
                🔁 Ôn lại câu vừa sai
              </span>
            )}
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F1F5F9] text-[#64748B] font-bold text-xs">
            {tier === 'standard' ? '⭐ Cơ bản' : '🚀 Thử thách'}
          </span>
        </div>

        <div className="text-center space-y-1">
          <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B]">
            {item.promptVi}
          </h3>
          <p className="text-base font-bold text-[#64748B]">{item.promptEn}</p>
        </div>

        <div key={instanceKey}>
          {item.kind === 'listen_choose_picture' && (
            <ListenChoosePictureView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
          {item.kind === 'listen_tick_cross' && (
            <ListenTickCrossView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
          {item.kind === 'picture_to_word' && (
            <PictureToWordView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
          {item.kind === 'match_pairs' && (
            <MatchPairsView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
          {item.kind === 'word_spelling' && (
            <WordSpellingView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
          {item.kind === 'fill_in_blank' && (
            <FillInBlankView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
          {item.kind === 'reorder_words' && (
            <ReorderWordsView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
          {item.kind === 'multiple_choice' && (
            <MultipleChoiceView item={item} disabled={Boolean(feedback)} onSubmit={handleAnswer} />
          )}
        </div>
      </SurfaceCard>

      {feedback && (
        <BottomFeedbackSheet
          status={feedback.status}
          title={feedback.title}
          explanationVi={feedback.explanationVi}
          correctAnswerText={feedback.correctAnswerText}
          onContinue={handleContinue}
          continueLabel={currentIdx + 1 >= queue.length ? 'Xem kết quả 🎉' : 'Câu tiếp theo'}
        />
      )}

      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận thoát bài tập"
        >
          <SurfaceCard className="w-full max-w-sm p-5 sm:p-6 text-center space-y-4">
            <h3 className="font-display font-extrabold text-xl text-[#1E293B]">
              Con muốn thoát bài tập?
            </h3>
            <p className="text-sm sm:text-base font-semibold text-[#64748B]">
              Con đang làm tới câu {currentIdx + 1}/{queue.length}. Nếu thoát lúc này, bài đang làm sẽ chưa được tính sao đâu nhé!
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <KidButton
                variant="success"
                size="md"
                className="flex-1"
                onClick={() => setShowExitConfirm(false)}
              >
                Làm tiếp
              </KidButton>
              <KidButton
                variant="ghost"
                size="md"
                className="flex-1 text-[#E11D48] hover:bg-[#FFF1F2]"
                onClick={() => {
                  audioManager.stop();
                  setShowExitConfirm(false);
                  onExit();
                }}
              >
                Thoát bài
              </KidButton>
            </div>
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}
