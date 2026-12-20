'use client';

import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { audioManager } from '@/lib/audio/AudioManager';
import { cn } from '@/lib/cn';

const PRESETS = [30, 60, 120, 300] as const;

export function ClassroomTimerBar() {
  const [totalSec, setTotalSec] = useState<number>(60);
  const [leftSec, setLeftSec] = useState<number>(60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          audioManager.playSfx('celebrate');
          return 0;
        }
        if (prev <= 4) {
          audioManager.playSfx('pop');
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectPreset = (sec: number) => {
    audioManager.playSfx('pop');
    setRunning(false);
    setTotalSec(sec);
    setLeftSec(sec);
  };

  const mm = String(Math.floor(leftSec / 60)).padStart(2, '0');
  const ss = String(leftSec % 60).padStart(2, '0');
  const isFinished = leftSec === 0;
  const isWarning = leftSec > 0 && leftSec <= 10;

  return (
    <div className="shrink-0 bg-[#EFF6FF] border-b-2 border-[#BFDBFE] px-4 py-2 flex flex-wrap items-center justify-center gap-2.5 sm:gap-4">
      <div className="inline-flex items-center gap-2">
        <Timer className={cn('w-5 h-5', isWarning || isFinished ? 'text-[#E11D48]' : 'text-[#0284C7]')} />
        <span
          className={cn(
            'font-display font-extrabold text-2xl sm:text-3xl tabular-nums min-w-[82px] text-center px-2.5 py-0.5 rounded-xl bg-white border-2',
            isFinished
              ? 'border-[#FF5C6C] text-[#E11D48] animate-pulse'
              : isWarning
                ? 'border-[#F59E0B] text-[#B45309]'
                : 'border-[#BAE6FD] text-[#0369A1]'
          )}
        >
          {isFinished ? 'HẾT GIỜ!' : `${mm}:${ss}`}
        </span>
      </div>

      <div className="inline-flex items-center gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => selectPreset(p)}
            className={cn(
              'px-2.5 py-1 rounded-xl font-display font-extrabold text-xs sm:text-sm border-2 cursor-pointer',
              totalSec === p
                ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                : 'bg-white text-[#475569] border-[#CBD5E1] hover:border-[#1CB0F6]'
            )}
          >
            {p < 60 ? `${p}s` : `${p / 60}p`}
          </button>
        ))}
      </div>

      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (leftSec === 0) setLeftSec(totalSec);
            setRunning((r) => !r);
          }}
          className={cn(
            'min-h-[36px] px-3.5 rounded-xl font-display font-extrabold text-sm text-white inline-flex items-center gap-1.5 cursor-pointer border-b-2 active:translate-y-[1px]',
            running
              ? 'bg-[#FF8A3D] border-[#EA580C]'
              : 'bg-[#58CC02] border-[#46A302]'
          )}
        >
          {running ? (
            <>
              <Pause className="w-4 h-4 fill-white" /> Dừng
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white" /> Bắt đầu
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setLeftSec(totalSec);
          }}
          className="w-9 h-9 rounded-xl bg-white border-2 border-[#CBD5E1] flex items-center justify-center text-[#475569] cursor-pointer hover:border-[#1CB0F6]"
          aria-label="Đặt lại đồng hồ"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
