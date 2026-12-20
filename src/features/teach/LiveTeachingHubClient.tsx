'use client';

import React, { useState } from 'react';
import { Gift, Presentation, Printer, Sparkles, Timer, Users } from 'lucide-react';
import type { MockExamData, UnitData } from '@/types/schema';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ClassroomModeStage } from '@/features/classroom/ClassroomModeStage';
import { ClassroomTimerBar } from '@/features/classroom/ClassroomTimerBar';
import { LuckyWheelGame } from './LuckyWheelGame';
import { MysteryBoxGame } from './MysteryBoxGame';
import { RandomNamePicker } from './RandomNamePicker';
import { PrintableWorksheetBuilder } from './PrintableWorksheetBuilder';
import { PrintableMockExamBuilder } from './PrintableMockExamBuilder';
import { cn } from '@/lib/cn';

type TeachTab = 'wheel' | 'mystery' | 'picker' | 'print';

export function LiveTeachingHubClient({
  units,
  exams = [],
}: {
  units: UnitData[];
  exams?: MockExamData[];
}) {
  const [tab, setTab] = useState<TeachTab>('wheel');
  const [printMode, setPrintMode] = useState<'worksheet' | 'exam'>('worksheet');
  const [selectedUnitId, setSelectedUnitId] = useState(units[0]?.id ?? 'unit-01');
  const [showClassroomPro, setShowClassroomPro] = useState(false);
  const [showTimer, setShowTimer] = useState(false);

  const activeUnit = units.find((u) => u.id === selectedUnitId) ?? units[0];
  if (!activeUnit) return null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Teacher Control Strip (Hidden on Print!) */}
      <SurfaceCard className="no-print bg-gradient-to-r from-[#F5F3FF] via-white to-[#EFF6FF] border-[#DDD6FE] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white border border-[#DDD6FE] font-display font-extrabold text-xs text-[#6D28D9]">
              👩‍🏫 Live Teaching Toolkit • 0đ (Chạy trực tiếp trên Tivi / Máy chiếu)
            </span>
            <p className="text-xs sm:text-sm font-bold text-[#475569] mt-1">
              Chọn Unit đang dạy để bật Chiếu bảng Pro (Từ vựng · Mẫu câu · Hội thoại · Phonics) hoặc tổ chức Game 4 tổ!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTimer((v) => !v)}
              className={cn(
                'min-h-[42px] px-3.5 rounded-2xl border-2 font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer',
                showTimer
                  ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                  : 'bg-white text-[#475569] border-[#E6ECF5] hover:border-[#1CB0F6]'
              )}
            >
              <Timer className="w-4 h-4" /> Đồng hồ
            </button>

            <KidButton
              variant="primary"
              size="sm"
              onClick={() => setShowClassroomPro(true)}
            >
              <Presentation className="w-4 h-4" /> Chiếu bảng Pro (U{activeUnit.number})
            </KidButton>
          </div>
        </div>

        {/* Unit Horizontal Picker for Games & Classroom Pro */}
        {tab !== 'print' && tab !== 'picker' && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {units.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedUnitId(u.id)}
                className={cn(
                  'px-3 py-1.5 rounded-xl border-2 font-display font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer transition-all',
                  selectedUnitId === u.id
                    ? 'bg-[#7C3AED] text-white border-[#6D28D9]'
                    : 'bg-white text-[#475569] border-[#E6ECF5] hover:border-[#A78BFA]'
                )}
              >
                {u.icon} U{u.number}: {u.titleEn}
              </button>
            ))}
          </div>
        )}
      </SurfaceCard>

      {showTimer && (
        <div className="no-print rounded-2xl overflow-hidden border-2 border-[#BFDBFE]">
          <ClassroomTimerBar />
        </div>
      )}

      {/* 4 Main Teaching Tool Tabs */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]">
        {(
          [
            { id: 'wheel', label: '🎡 Vòng quay 4 Tổ', icon: Sparkles, activeBg: 'bg-[#FFC800] text-[#713F12]' },
            { id: 'mystery', label: '🎁 12 Ô số Bí mật', icon: Gift, activeBg: 'bg-[#FF8A3D] text-white' },
            { id: 'picker', label: '🎯 Quay tên HS', icon: Users, activeBg: 'bg-[#1CB0F6] text-white' },
            { id: 'print', label: '🖨️ In Phiếu A4', icon: Printer, activeBg: 'bg-[#58CC02] text-white' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'min-h-[46px] px-3 py-2 rounded-xl font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all',
              tab === t.id ? `${t.activeBg} shadow-xs` : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Active Tool Area */}
      {tab === 'wheel' && <LuckyWheelGame key={`wheel-${activeUnit.id}`} unit={activeUnit} />}
      {tab === 'mystery' && <MysteryBoxGame key={`box-${activeUnit.id}`} unit={activeUnit} />}
      {tab === 'picker' && <RandomNamePicker />}
      {tab === 'print' && (
        <div className="space-y-4">
          <div className="no-print grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5] max-w-xl">
            <button
              type="button"
              onClick={() => setPrintMode('worksheet')}
              className={cn(
                'min-h-[42px] px-3 py-1.5 rounded-xl font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all',
                printMode === 'worksheet'
                  ? 'bg-[#58CC02] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              )}
            >
              📄 Phiếu bài tập trộn Unit
            </button>
            <button
              type="button"
              onClick={() => setPrintMode('exam')}
              className={cn(
                'min-h-[42px] px-3 py-1.5 rounded-xl font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all',
                printMode === 'exam'
                  ? 'bg-[#1CB0F6] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              )}
            >
              📝 6 Đề thi thử TT27 (10đ)
            </button>
          </div>

          {printMode === 'worksheet' ? (
            <PrintableWorksheetBuilder units={units} />
          ) : (
            <PrintableMockExamBuilder exams={exams} />
          )}
        </div>
      )}

      {/* Fullscreen Classroom Mode Pro Overlay */}
      {showClassroomPro && (
        <ClassroomModeStage
          unit={activeUnit}
          initialMode="vocab"
          onClose={() => setShowClassroomPro(false)}
        />
      )}
    </div>
  );
}
