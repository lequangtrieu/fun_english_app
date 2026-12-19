'use client';

import React from 'react';
import { cn } from '@/lib/cn';
import { audioManager } from '@/lib/audio/AudioManager';

export type KidButtonVariant = 'primary' | 'success' | 'gold' | 'coral' | 'secondary' | 'danger' | 'ghost';
export type KidButtonSize = 'sm' | 'md' | 'lg';

interface KidButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: KidButtonVariant;
  size?: KidButtonSize;
  playPop?: boolean;
}

const VARIANT_CLASSES: Record<KidButtonVariant, string> = {
  primary:
    'bg-[#1CB0F6] text-white border-[#1492CE] hover:bg-[#29B9FF] active:border-b-0 active:translate-y-[4px]',
  success:
    'bg-[#58CC02] text-white border-[#46A302] hover:bg-[#62D907] active:border-b-0 active:translate-y-[4px]',
  gold:
    'bg-[#FFC800] text-[#1E293B] border-[#E0A800] hover:bg-[#FFD22B] active:border-b-0 active:translate-y-[4px]',
  coral:
    'bg-[#FF8A3D] text-white border-[#E06B1F] hover:bg-[#FF9955] active:border-b-0 active:translate-y-[4px]',
  danger:
    'bg-[#FF5C6C] text-white border-[#D94152] hover:bg-[#FF707E] active:border-b-0 active:translate-y-[4px]',
  secondary:
    'bg-white text-[#1E293B] border-[#CBD5E1] border-2 border-b-4 hover:bg-[#F8FAFC] active:border-b-2 active:translate-y-[2px]',
  ghost:
    'bg-transparent text-[#64748B] border-transparent hover:bg-[#F1F5F9] hover:text-[#1E293B]',
};

const SIZE_CLASSES: Record<KidButtonSize, string> = {
  sm: 'min-h-[44px] px-4 py-2 text-base rounded-2xl',
  md: 'min-h-[52px] px-6 py-3 text-lg rounded-2xl',
  lg: 'min-h-[60px] px-8 py-3.5 text-xl rounded-3xl',
};

export function KidButton({
  variant = 'primary',
  size = 'md',
  playPop = true,
  className,
  onClick,
  disabled,
  children,
  ...rest
}: KidButtonProps) {
  const is3D = variant !== 'ghost' && variant !== 'secondary';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        if (playPop && !disabled) {
          audioManager.playSfx('pop');
        }
        onClick?.(e);
      }}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-display font-bold tracking-wide select-none cursor-pointer transition-all duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1CB0F6]/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0',
        is3D && 'border-b-4',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
