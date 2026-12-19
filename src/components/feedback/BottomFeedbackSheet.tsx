'use client';

import React from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

interface BottomFeedbackSheetProps {
  status: 'correct' | 'wrong';
  title: string;
  explanationVi: string;
  correctAnswerText?: string;
  onContinue: () => void;
  continueLabel?: string;
}

export function BottomFeedbackSheet({
  status,
  title,
  explanationVi,
  correctAnswerText,
  onContinue,
  continueLabel = 'Tiếp tục',
}: BottomFeedbackSheetProps) {
  const isCorrect = status === 'correct';

  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 border-t-4 px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl transition-transform',
        isCorrect
          ? 'bg-[#ECFDDF] border-[#58CC02] text-[#1E4600]'
          : 'bg-[#FFF0F2] border-[#FF5C6C] text-[#7F1D1D]'
      )}
      role="status"
      aria-live="polite"
    >
      <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {isCorrect ? (
            <CheckCircle2 className="w-8 h-8 text-[#58CC02] shrink-0 mt-0.5" />
          ) : (
            <Sparkles className="w-8 h-8 text-[#FF5C6C] shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-display font-extrabold text-xl">{title}</p>
            {correctAnswerText && !isCorrect && (
              <p className="text-base font-bold mt-0.5">
                Đáp án đúng: <span className="underline">{correctAnswerText}</span>
              </p>
            )}
            <p className="text-base mt-1 opacity-90">{explanationVi}</p>
          </div>
        </div>
        <KidButton
          variant={isCorrect ? 'success' : 'coral'}
          size="md"
          onClick={onContinue}
          className="w-full sm:w-auto shrink-0"
        >
          {continueLabel}
        </KidButton>
      </div>
    </div>
  );
}
