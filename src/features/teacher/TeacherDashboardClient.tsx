'use client';

import React, { useState } from 'react';
import {
  AudioLines,
  BookOpen,
  Gift,
  MessageCircle,
  MessageSquareText,
  Presentation,
  QrCode,
  Timer,
  Users,
  X,
} from 'lucide-react';
import type { GradeId, UnitData } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ClassroomModeStage } from '@/features/classroom/ClassroomModeStage';
import { ClassroomTimerBar } from '@/features/classroom/ClassroomTimerBar';
import { MysteryBoxGame } from './MysteryBoxGame';
import { RandomNamePicker } from './RandomNamePicker';
import { TeacherAssignQrPanel } from './TeacherAssignQrPanel';
import { cn } from '@/lib/cn';

type TeacherTab = 'present' | 'mystery' | 'assign';
type PresentMode = 'vocab' | 'patterns' | 'roleplay' | 'phonics';

export interface TeacherGradeBundle {
  gradeId: GradeId;
  nameVi: string;
  units: UnitData[];
}

export function TeacherDashboardClient({ gradeBundles }: { gradeBundles: TeacherGradeBundle[] }) {
  const [selectedGradeId, setSelectedGradeId] = useState<GradeId>(
    gradeBundles[0]?.gradeId ?? 'e5'
  );
  const currentBundle =
    gradeBundles.find((b) => b.gradeId === selectedGradeId) ?? gradeBundles[0];
  const units = currentBundle?.units ?? [];

  const [semester, setSemester] = useState<'hk1' | 'hk2'>('hk1');
  const [selectedUnitId, setSelectedUnitId] = useState(units[0]?.id ?? 'unit-01');
  const [tab, setTab] = useState<TeacherTab>('present');
  const [presentStageMode, setPresentStageMode] = useState<PresentMode | null>(null);
  const [showTimer, setShowTimer] = useState(false);
  const [showNamePickerModal, setShowNamePickerModal] = useState(false);

  const visibleUnits = units.filter((u) => u.semester === semester);
  const activeUnit = units.find((u) => u.id === selectedUnitId) ?? visibleUnits[0] ?? units[0];
  if (!activeUnit || !currentBundle) return null;

  const handleSwitchGrade = (nextGrade: GradeId) => {
    setSelectedGradeId(nextGrade);
    setSemester('hk1');
    const nextBundle = gradeBundles.find((b) => b.gradeId === nextGrade);
    const firstUnit = nextBundle?.units[0];
    if (firstUnit) setSelectedUnitId(firstUnit.id);
  };

  const handleSwitchSemester = (nextSem: 'hk1' | 'hk2') => {
    setSemester(nextSem);
    const firstInSem = units.find((u) => u.semester === nextSem);
    if (firstInSem) setSelectedUnitId(firstInSem.id);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Thanh Chọn Bài Dạy & Công cụ Nhanh trên lớp */}
      <SurfaceCard className="p-4 sm:p-5 bg-gradient-to-r from-[#F5F3FF] via-white to-[#EFF6FF] border-[#DDD6FE] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {gradeBundles.length > 1 ? (
                <div className="inline-flex rounded-xl bg-white p-0.5 border border-[#DDD6FE]">
                  {gradeBundles.map((b) => (
                    <button
                      key={b.gradeId}
                      type="button"
                      onClick={() => handleSwitchGrade(b.gradeId)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer transition-colors',
                        selectedGradeId === b.gradeId
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-[#64748B] hover:text-[#1E293B]'
                      )}
                    >
                      {b.nameVi}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="px-3 py-0.5 rounded-full bg-[#7C3AED] text-white font-display font-extrabold text-xs">
                  {currentBundle.nameVi} • Global Success
                </span>
              )}
              <div className="inline-flex rounded-xl bg-white p-0.5 border border-[#DDD6FE]">
                <button
                  type="button"
                  onClick={() => handleSwitchSemester('hk1')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer transition-colors',
                    semester === 'hk1' ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
                  )}
                >
                  HK1 (U1–10)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchSemester('hk2')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer transition-colors',
                    semester === 'hk2' ? 'bg-[#FF8A3D] text-white' : 'text-[#64748B]'
                  )}
                >
                  HK2 (U11–20)
                </button>
              </div>
            </div>
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B] mt-1.5">
              {activeUnit.icon} Unit {activeUnit.number}: {activeUnit.titleEn}{' '}
              <span className="text-base font-bold text-[#64748B]">({activeUnit.titleVi})</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTimer((v) => !v)}
              className={cn(
                'min-h-[42px] px-3.5 rounded-2xl border-2 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
                showTimer
                  ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                  : 'bg-white text-[#475569] border-[#E6ECF5] hover:border-[#1CB0F6]'
              )}
            >
              <Timer className="w-4 h-4" /> Đồng hồ
            </button>

            {FEATURE_FLAGS.teacher.randomNamePicker && (
              <button
                type="button"
                onClick={() => setShowNamePickerModal(true)}
                className="min-h-[42px] px-3.5 rounded-2xl border-2 bg-white text-[#0369A1] border-[#BAE6FD] hover:bg-[#EFF6FF] font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-4 h-4" /> Quay gọi tên HS
              </button>
            )}

            {FEATURE_FLAGS.teacher.classroomPresentation && (
              <KidButton
                variant="primary"
                size="sm"
                onClick={() => setPresentStageMode('vocab')}
                className="bg-[#7C3AED] border-[#5B21B6] hover:bg-[#6D28D9]"
              >
                <Presentation className="w-4 h-4" /> Chiếu bảng ngay
              </KidButton>
            )}
          </div>
        </div>

        {/* Chọn nhanh Unit trong học kỳ */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {visibleUnits.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setSelectedUnitId(u.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl border-2 font-display font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer transition-all',
                selectedUnitId === u.id
                  ? 'bg-[#7C3AED] text-white border-[#5B21B6] shadow-xs'
                  : 'bg-white text-[#475569] border-[#E6ECF5] hover:border-[#A78BFA]'
              )}
            >
              {u.icon} U{u.number}: {u.titleEn}
            </button>
          ))}
        </div>
      </SurfaceCard>

      {showTimer && (
        <div className="rounded-2xl overflow-hidden border-2 border-[#BFDBFE]">
          <ClassroomTimerBar />
        </div>
      )}

      {/* Đúng 3 Trụ cột Cốt lõi của Giáo viên (đã ẩn Vòng quay 4 Tổ & In HTML A4) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]">
        <button
          type="button"
          onClick={() => setTab('present')}
          className={cn(
            'min-h-[48px] px-4 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-all',
            tab === 'present'
              ? 'bg-[#7C3AED] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          <Presentation className="w-5 h-5" /> 1. Chiếu bảng Pro
        </button>

        {FEATURE_FLAGS.teacher.mysteryBoxGame && (
          <button
            type="button"
            onClick={() => setTab('mystery')}
            className={cn(
              'min-h-[48px] px-4 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-all',
              tab === 'mystery'
                ? 'bg-[#FF8A3D] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <Gift className="w-5 h-5" /> 2. 12 Ô số Bí mật
          </button>
        )}

        {FEATURE_FLAGS.teacher.assignQrBuilder && (
          <button
            type="button"
            onClick={() => setTab('assign')}
            className={cn(
              'min-h-[48px] px-4 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-all',
              tab === 'assign'
                ? 'bg-[#58CC02] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <QrCode className="w-5 h-5" /> 3. Giao bài &amp; QR Zalo
          </button>
        )}
      </div>

      {/* Nội dung từng trụ cột */}
      {tab === 'present' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {(
              [
                {
                  mode: 'vocab' as const,
                  title: 'Chiếu Từ vựng',
                  subtitle: `${activeUnit.vocab.length} thẻ từ hình lớn + loa SGK + ẩn/hiện chữ`,
                  icon: BookOpen,
                  cardClass: 'border-[#BAE6FD] hover:border-[#1CB0F6] bg-gradient-to-b from-white to-[#EFF6FF]',
                  iconClass: 'bg-[#E0F2FE] text-[#0284C7]',
                },
                {
                  mode: 'patterns' as const,
                  title: 'Chiếu Mẫu câu',
                  subtitle: `${activeUnit.patterns.length} mẫu câu Lesson 1 & 2 tương tác thay tranh`,
                  icon: MessageSquareText,
                  cardClass: 'border-[#FED7AA] hover:border-[#FF8A3D] bg-gradient-to-b from-white to-[#FFF7ED]',
                  iconClass: 'bg-[#FFEDD5] text-[#EA580C]',
                },
                {
                  mode: 'roleplay' as const,
                  title: 'Hội thoại Đóng vai',
                  subtitle: 'Bật từng câu thoại + tắt tiếng nhân vật A/B cho lớp đọc',
                  icon: MessageCircle,
                  cardClass: 'border-[#BBF7D0] hover:border-[#58CC02] bg-gradient-to-b from-white to-[#F0FDF4]',
                  iconClass: 'bg-[#DCFCE7] text-[#15803D]',
                },
                {
                  mode: 'phonics' as const,
                  title: 'Chiếu Trọng âm / Ngữ điệu',
                  subtitle: `${activeUnit.phonics.length} nội dung Lesson 3 cỡ lớn kèm audio`,
                  icon: AudioLines,
                  cardClass: 'border-[#DDD6FE] hover:border-[#7C3AED] bg-gradient-to-b from-white to-[#F5F3FF]',
                  iconClass: 'bg-[#EDE9FE] text-[#6D28D9]',
                },
              ]
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => setPresentStageMode(item.mode)}
                  className={cn(
                    'rounded-3xl border-2 p-5 text-left transition-all cursor-pointer active:scale-[0.98] flex flex-col justify-between gap-4 shadow-xs',
                    item.cardClass
                  )}
                >
                  <span className={cn('w-12 h-12 rounded-2xl flex items-center justify-center', item.iconClass)}>
                    <Icon className="w-6 h-6" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display font-extrabold text-lg text-[#1E293B]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-[#64748B] leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bản xem nhanh Từ vựng & Mẫu câu của Unit cho GV liếc nhanh trước giờ dạy */}
          <SurfaceCard className="p-5 space-y-3">
            <h2 className="font-display font-extrabold text-lg text-[#1E293B]">
              📋 Tóm tắt nhanh nội dung Unit {activeUnit.number} (Chuẩn SGK)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0284C7]">
                  Từ vựng trọng tâm ({activeUnit.vocab.length} từ)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeUnit.vocab.map((v) => (
                    <span
                      key={v.id}
                      className="px-2.5 py-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-[#1E293B]"
                    >
                      {v.word} <span className="text-[#64748B] font-semibold">({v.meaningVi})</span>
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
                  Mẫu câu trọng tâm ({activeUnit.patterns.length} mẫu)
                </p>
                <ul className="space-y-1.5 text-sm font-semibold text-[#334155]">
                  {activeUnit.patterns.map((p) => (
                    <li key={p.id} className="rounded-xl bg-[#FFF7ED] border border-[#FED7AA] px-3 py-2">
                      <span className="font-extrabold text-[#C2410C]">L{p.lesson}:</span>{' '}
                      {p.questionTemplate} → {p.answerTemplate}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </SurfaceCard>
        </div>
      )}

      {tab === 'mystery' && FEATURE_FLAGS.teacher.mysteryBoxGame && (
        <div className="space-y-3">
          {FEATURE_FLAGS.teacher.randomNamePicker && (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#EFF6FF] border-2 border-[#BAE6FD] px-4 py-2.5">
              <p className="text-xs sm:text-sm font-bold text-[#0369A1]">
                💡 Mẹo dạy trên lớp: Bấm <strong>Quay gọi tên HS</strong> để chọn ngẫu nhiên bạn lên mở ô số!
              </p>
              <button
                type="button"
                onClick={() => setShowNamePickerModal(true)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#1CB0F6] hover:bg-[#0284C7] text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Users className="w-4 h-4" /> Quay gọi tên HS
              </button>
            </div>
          )}
          <MysteryBoxGame key={`mystery-${activeUnit.id}`} unit={activeUnit} />
        </div>
      )}

      {tab === 'assign' && FEATURE_FLAGS.teacher.assignQrBuilder && (
        <TeacherAssignQrPanel unit={activeUnit} />
      )}

      {/* Fullscreen Classroom Mode Pro */}
      {presentStageMode && (
        <ClassroomModeStage
          unit={activeUnit}
          initialMode={presentStageMode}
          onClose={() => setPresentStageMode(null)}
        />
      )}

      {/* Modal Quay gọi tên học sinh công bằng */}
      {showNamePickerModal && FEATURE_FLAGS.teacher.randomNamePicker && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Quay gọi tên học sinh"
        >
          <div className="w-full max-w-3xl bg-[#FFFDF7] rounded-3xl border-2 border-[#CBD5E1] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 bg-[#1E1B4B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#93C5FD]" />
                <span className="font-display font-extrabold text-lg">Quay gọi tên Học sinh</span>
              </div>
              <button
                type="button"
                onClick={() => setShowNamePickerModal(false)}
                aria-label="Đóng cửa sổ gọi tên"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <RandomNamePicker />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
