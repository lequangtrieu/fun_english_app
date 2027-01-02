'use client';

import React from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { audioManager } from '@/lib/audio/AudioManager';
import { useTeacherSession } from '@/features/teacher/useTeacherSession';
import { cn } from '@/lib/cn';

export const TEAM_CONFIGS = [
  {
    id: 0,
    name: 'Tổ 1',
    emoji: '🔵',
    border: 'border-[#BAE6FD]',
    text: 'text-[#0284C7]',
    btn: 'bg-[#1CB0F6]',
    cardActive: 'border-[#1CB0F6] bg-[#EFF6FF] text-[#0369A1]',
  },
  {
    id: 1,
    name: 'Tổ 2',
    emoji: '🟠',
    border: 'border-[#FED7AA]',
    text: 'text-[#EA580C]',
    btn: 'bg-[#FF8A3D]',
    cardActive: 'border-[#FF8A3D] bg-[#FFF7ED] text-[#C2410C]',
  },
  {
    id: 2,
    name: 'Tổ 3',
    emoji: '🟢',
    border: 'border-[#BBF7D0]',
    text: 'text-[#15803D]',
    btn: 'bg-[#58CC02]',
    cardActive: 'border-[#58CC02] bg-[#ECFDDF] text-[#15803D]',
  },
  {
    id: 3,
    name: 'Tổ 4',
    emoji: '🟣',
    border: 'border-[#DDD6FE]',
    text: 'text-[#6D28D9]',
    btn: 'bg-[#8B5CF6]',
    cardActive: 'border-[#8B5CF6] bg-[#F5F3FF] text-[#6D28D9]',
  },
] as const;

interface StripScoreboardProps {
  variant?: 'strip';
  step?: number;
  showTeamCountToggle?: boolean;
  showResetButton?: boolean;
}

interface CardsScoreboardProps {
  variant: 'cards';
  step?: number;
  activeTeam?: number;
  activeTurnHint?: string;
  onSelectTeam?: (teamIdx: number) => void;
}

type TeamScoreboardBarProps = StripScoreboardProps | CardsScoreboardProps;

export function TeamScoreboardBar(props: TeamScoreboardBarProps) {
  const { session, setTeamCount, adjustTeamScore, resetTeamScores } = useTeacherSession();
  const step = props.step ?? 1;

  const handleAdjust = (idx: number, delta: number) => {
    audioManager.playSfx(delta > 0 ? 'correct' : 'pop');
    adjustTeamScore(idx, delta);
  };

  if (props.variant === 'cards') {
    const { activeTeam, activeTurnHint = '👈 Chọn ô', onSelectTeam } = props;
    const safeActive =
      activeTeam !== undefined ? activeTeam % session.teamCount : undefined;

    return (
      <div
        className={cn(
          'grid gap-2.5',
          session.teamCount === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
        )}
      >
        {TEAM_CONFIGS.slice(0, session.teamCount).map((t, idx) => {
          const isTurn = safeActive === idx;
          return (
            <div
              key={t.id}
              onClick={() => onSelectTeam?.(idx)}
              className={cn(
                'rounded-2xl border-2 p-2.5 text-center transition-all',
                onSelectTeam && 'cursor-pointer',
                isTurn
                  ? `${t.cardActive} ring-4 ring-[#FFC800]/60 scale-[1.01]`
                  : 'bg-white border-[#E6ECF5] opacity-85'
              )}
            >
              <p className="font-display font-extrabold text-xs sm:text-sm">
                {t.emoji} {t.name} {isTurn && activeTurnHint}
              </p>
              <div className="flex items-center justify-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAdjust(idx, -step);
                  }}
                  className="w-7 h-7 rounded-lg bg-white/90 border border-[#CBD5E1] hover:border-[#EF4444] text-[#475569] flex items-center justify-center cursor-pointer"
                  aria-label={`Trừ ${step} điểm của ${t.name}`}
                  title={`-${step} điểm`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1E293B] min-w-[44px] tabular-nums">
                  {session.teamScores[idx]}
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAdjust(idx, step);
                  }}
                  className="w-7 h-7 rounded-lg bg-white/90 border border-[#CBD5E1] hover:border-[#58CC02] text-[#15803D] flex items-center justify-center cursor-pointer"
                  aria-label={`Cộng ${step} điểm cho ${t.name}`}
                  title={`+${step} điểm`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const { showTeamCountToggle = true, showResetButton = true } = props;

  return (
    <div className="shrink-0 bg-[#FEFCE8] border-b-2 border-[#FEF08A] px-3 py-1.5 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
      {showTeamCountToggle && (
        <div className="inline-flex bg-white p-0.5 rounded-xl border border-[#FDE68A]">
          {([2, 4] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => setTeamCount(cnt)}
              className={cn(
                'px-2.5 py-0.5 rounded-lg font-display font-extrabold text-xs cursor-pointer',
                session.teamCount === cnt ? 'bg-[#EAB308] text-white' : 'text-[#854D0E]'
              )}
            >
              {cnt} Tổ
            </button>
          ))}
        </div>
      )}

      {TEAM_CONFIGS.slice(0, session.teamCount).map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-2xl border-2',
            t.border
          )}
        >
          <span className={cn('font-display font-extrabold text-xs sm:text-sm', t.text)}>
            {t.emoji} {t.name}
          </span>
          <button
            type="button"
            onClick={() => handleAdjust(t.id, -step)}
            className="w-6 h-6 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] flex items-center justify-center cursor-pointer"
            aria-label={`Trừ ${step} điểm của ${t.name}`}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] min-w-[26px] text-center tabular-nums">
            {session.teamScores[t.id]}
          </span>
          <button
            type="button"
            onClick={() => handleAdjust(t.id, step)}
            className={cn(
              'w-7 h-7 rounded-lg text-white flex items-center justify-center cursor-pointer active:scale-95',
              t.btn
            )}
            aria-label={`Cộng ${step} điểm cho ${t.name}`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      ))}

      {showResetButton && (
        <button
          type="button"
          onClick={resetTeamScores}
          className="text-xs font-extrabold text-[#64748B] hover:text-[#1E293B] inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> 0 điểm
        </button>
      )}
    </div>
  );
}
