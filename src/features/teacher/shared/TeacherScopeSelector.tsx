'use client';

import React from 'react';
import { BookOpenCheck, Check, Layers } from 'lucide-react';
import type { MockExamData, UnitData } from '@/types/schema';
import {
  hasMultipleLessons,
  resolveScopeUnits,
  type GameScopeConfig,
  type GameScopeMode,
  type LessonScope,
} from './unitQuestionPool';
import { audioManager } from '@/lib/audio/AudioManager';
import { cn } from '@/lib/cn';

interface TeacherScopeSelectorProps {
  currentUnit: UnitData;
  allUnits: readonly UnitData[];
  examPapers?: readonly MockExamData[];
  scope: GameScopeConfig;
  totalQuestions?: number;
  onChange: (next: GameScopeConfig) => void;
}

export function TeacherScopeSelector({
  currentUnit,
  allUnits,
  examPapers = [],
  scope,
  totalQuestions,
  onChange,
}: TeacherScopeSelectorProps) {
  const resolvedUnits = resolveScopeUnits(allUnits, currentUnit, scope);
  const hk1Units = allUnits.filter((u) => u.semester === 'hk1');
  const hk2Units = allUnits.filter((u) => u.semester === 'hk2');

  const relevantSemesters = new Set(resolvedUnits.map((u) => u.semester));
  const availableExamsCount = examPapers.filter((e) =>
    scope.mode === 'hk1' || scope.mode === 'hk2'
      ? e.semester === scope.mode
      : relevantSemesters.has(e.semester)
  ).length;

  const setMode = (mode: GameScopeMode) => {
    audioManager.playSfx('pop');
    const nextSelected =
      mode === 'multi_unit' && scope.selectedUnitIds.length === 0
        ? [currentUnit.id]
        : scope.selectedUnitIds;
    onChange({
      ...scope,
      mode,
      lessonScope: mode === 'current_unit' ? scope.lessonScope : 'all',
      selectedUnitIds: nextSelected,
    });
  };

  const setLessonScope = (lessonScope: LessonScope) => {
    audioManager.playSfx('pop');
    onChange({ ...scope, lessonScope });
  };

  const toggleUnitId = (unitId: string) => {
    audioManager.playSfx('pop');
    const exists = scope.selectedUnitIds.includes(unitId);
    let nextIds: string[];
    if (exists) {
      // Giữ tối thiểu 1 Unit được chọn
      if (scope.selectedUnitIds.length <= 1) return;
      nextIds = scope.selectedUnitIds.filter((id) => id !== unitId);
    } else {
      nextIds = [...scope.selectedUnitIds, unitId];
    }
    onChange({ ...scope, mode: 'multi_unit', selectedUnitIds: nextIds });
  };

  const toggleExams = () => {
    audioManager.playSfx('pop');
    onChange({ ...scope, includeExams: !scope.includeExams });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* 4 Chế độ phạm vi */}
          <div className="inline-flex flex-wrap bg-[#F1F5F9] p-0.5 rounded-xl border border-[#E2E8F0]">
            {(
              [
                { id: 'current_unit' as const, label: `Unit ${currentUnit.number}` },
                { id: 'multi_unit' as const, label: 'Chọn nhiều Unit' },
                ...(hk1Units.length > 0 ? [{ id: 'hk1' as const, label: 'Cả HK1' }] : []),
                ...(hk2Units.length > 0 ? [{ id: 'hk2' as const, label: 'Cả HK2' }] : []),
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer transition-colors',
                  scope.mode === opt.id
                    ? 'bg-[#7C3AED] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Bộ lọc Lesson 1 / Lesson 2 khi chơi đúng 1 Unit ở khối E3-E5 */}
          {scope.mode === 'current_unit' && hasMultipleLessons(currentUnit) && (
            <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-xl border border-[#E2E8F0]">
              {(
                [
                  { id: 'all' as const, label: 'Cả Unit' },
                  { id: 1 as const, label: 'L1' },
                  { id: 2 as const, label: 'L2' },
                ]
              ).map((opt) => (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => setLessonScope(opt.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer',
                    scope.lessonScope === opt.id ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Tùy chọn gộp câu từ Đề thi thử trên web (tự hiện khi khối có đề thi thử) */}
          {availableExamsCount > 0 && (
            <button
              type="button"
              onClick={toggleExams}
              className={cn(
                'min-h-[30px] px-2.5 py-1 rounded-xl border font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors',
                scope.includeExams
                  ? 'bg-[#FEFCE8] border-[#FDE047] text-[#B45309]'
                  : 'bg-white border-[#E2E8F0] text-[#64748B] hover:border-[#FDE047]'
              )}
              title="Bổ sung thêm câu hỏi từ Đề thi thử trên web vào kho câu hỏi trò chơi"
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              {scope.includeExams ? '✓ Kèm Đề thi thử' : `+ Đề thi thử (${availableExamsCount})`}
            </button>
          )}
        </div>

        {/* Tóm tắt số Unit & số câu trong kho hiện tại */}
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] font-display font-bold text-xs text-[#475569]">
          <Layers className="w-3.5 h-3.5 text-[#7C3AED]" />
          {resolvedUnits.length} Unit
          {totalQuestions !== undefined && ` • ${totalQuestions} câu`}
        </span>
      </div>

      {/* Bảng tích chọn nhiều Unit (VD: U11 + U12) */}
      {scope.mode === 'multi_unit' && (
        <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#475569]">
              Chạm để chọn nhiều Unit (đang chọn {resolvedUnits.length} Unit):
            </span>
            <div className="flex items-center gap-1.5">
              {hk1Units.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('pop');
                    onChange({
                      ...scope,
                      mode: 'multi_unit',
                      selectedUnitIds: hk1Units.map((u) => u.id),
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg bg-white border border-[#BAE6FD] text-[#0369A1] font-display font-bold text-[11px] cursor-pointer hover:bg-[#EFF6FF]"
                >
                  Chọn hết HK1
                </button>
              )}
              {hk2Units.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('pop');
                    onChange({
                      ...scope,
                      mode: 'multi_unit',
                      selectedUnitIds: hk2Units.map((u) => u.id),
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg bg-white border border-[#FED7AA] text-[#C2410C] font-display font-bold text-[11px] cursor-pointer hover:bg-[#FFF7ED]"
                >
                  Chọn hết HK2
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {allUnits.map((u) => {
              const selected = scope.selectedUnitIds.includes(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggleUnitId(u.id)}
                  title={`Unit ${u.number}: ${u.titleEn}`}
                  className={cn(
                    'px-2.5 py-1 rounded-xl border font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition-all',
                    selected
                      ? u.semester === 'hk1'
                        ? 'bg-[#1CB0F6] border-[#1492CE] text-white shadow-xs'
                        : 'bg-[#FF8A3D] border-[#EA580C] text-white shadow-xs'
                      : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#94A3B8]'
                  )}
                >
                  {selected && <Check className="w-3 h-3 stroke-[3]" />}
                  <span>U{u.number}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
