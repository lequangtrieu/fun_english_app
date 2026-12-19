import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';

interface StarRatingProps {
  earned: number; // 0..3
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-5 h-5',
  md: 'w-7 h-7',
  lg: 'w-10 h-10',
};

export function StarRating({
  earned,
  max = 3,
  size = 'md',
  className,
}: StarRatingProps) {
  return (
    <div
      className={cn('inline-flex items-center gap-1', className)}
      aria-label={`${earned} trên ${max} sao`}
    >
      {Array.from({ length: max }).map((_, idx) => {
        const filled = idx < earned;
        return (
          <Star
            key={idx}
            className={cn(
              SIZE_MAP[size],
              'transition-transform duration-200',
              filled
                ? 'fill-[#FFC800] text-[#E0A800] drop-shadow-xs scale-105'
                : 'fill-[#E6ECF5] text-[#CBD5E1]'
            )}
          />
        );
      })}
    </div>
  );
}
