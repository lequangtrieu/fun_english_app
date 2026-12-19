import React from 'react';
import { cn } from '@/lib/cn';

interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  interactive?: boolean;
}

export function SurfaceCard({
  padded = true,
  interactive = false,
  className,
  children,
  ...rest
}: SurfaceCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-[24px] border-2 border-[#E6ECF5] shadow-[0_6px_0_0_rgba(226,232,240,0.75)]',
        padded && 'p-5 sm:p-6',
        interactive &&
          'transition-transform duration-150 hover:-translate-y-1 hover:border-[#1CB0F6]/60 cursor-pointer',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
