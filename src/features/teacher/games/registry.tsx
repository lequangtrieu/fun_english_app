'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { MockExamData, UnitData } from '@/types/schema';

export interface ClassroomGameProps {
  unit: UnitData;
  allUnits: readonly UnitData[];
  examPapers?: readonly MockExamData[];
  keyboardDisabled?: boolean;
  onOpenNamePicker?: () => void;
}

export interface ClassroomGameDefinition {
  id: string;
  titleVi: string;
  shortLabelVi: string;
  subtitleVi: string;
  emoji: string;
  Component: ComponentType<ClassroomGameProps>;
}

const MysteryBoxGameDynamic = dynamic(
  () => import('@/features/teacher/MysteryBoxGame').then((m) => m.MysteryBoxGame),
  {
    loading: () => (
      <div className="rounded-3xl bg-white border-2 border-[#E6ECF5] p-8 text-center font-display font-bold text-[#64748B]">
        Đang mở trò chơi 12 Ô số Bí mật...
      </div>
    ),
  }
);

const PassTheBallGameDynamic = dynamic(
  () => import('@/features/teacher/PassTheBallGame').then((m) => m.PassTheBallGame),
  {
    loading: () => (
      <div className="rounded-3xl bg-white border-2 border-[#E6ECF5] p-8 text-center font-display font-bold text-[#64748B]">
        Đang mở trò chơi Chuyền Bóng Âm Nhạc...
      </div>
    ),
  }
);

/**
 * Danh mục trò chơi ôn tập lớp học (Game Registry).
 * Khi thêm game mới: chỉ cần tạo 1 file độc lập nhận ClassroomGameProps,
 * dùng chung TeamScoreboardBar + TeacherFullscreenShell + TeacherScopeSelector + unitQuestionPool,
 * rồi đăng ký thêm 1 mục lazy-load tại đây.
 */
export const CLASSROOM_GAMES: readonly ClassroomGameDefinition[] = [
  {
    id: 'mystery-box',
    titleVi: '12 Ô số Bí mật',
    shortLabelVi: '12 Ô số Bí mật',
    subtitleVi: 'Mở ô số trả lời từ vựng, mẫu câu & nhận hộp quà cộng điểm tổ',
    emoji: '🎁',
    Component: MysteryBoxGameDynamic,
  },
  {
    id: 'pass-the-ball',
    titleVi: 'Chuyền Bóng Âm Nhạc',
    shortLabelVi: 'Chuyền Bóng Âm Nhạc',
    subtitleVi: 'Phát nhạc xổ số ngẫu nhiên 10–30s, nhạc tắt hiện câu hỏi nhiều dạng cộng điểm tổ',
    emoji: '⚽',
    Component: PassTheBallGameDynamic,
  },
];
