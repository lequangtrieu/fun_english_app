import React from 'react';
import { cn } from '@/lib/cn';

interface ProgressBarProps {
  value: number; // 0..100
  color?: 'sky' | 'meadow' | 'gold' | 'coral';
  label?: string;
  className?: string;
}

const COLOR_MAP = {
  sky: 'bg-[#1CB0F6]',
  meadow: 'bg-[#58CC02]',
  gold: 'bg-[#FFC800]',
  coral: 'bg-[#FF8A3D]',
};

export function ProgressBar({
  value,
  color = 'meadow',
  label,
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="flex justify-between items-center mb-1.5 text-sm font-bold text-[#64748B]">
          <span>{label}</span>
          <span>{clamped}%</span>
        </div>
      )}
      <div className="h-4 w-full bg-[#E6ECF5] rounded-full overflow-hidden p-0.5">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300 relative overflow-hidden',
            COLOR_MAP[color]
          )}
          style={{ width: `${clamped}%` }}
        >
          <div className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/35" />
        </div>
      </div>
    </div>
  );
}
