'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookMarked,
  BookOpen,
  ClipboardCheck,
  FileText,
  Gift,
  MessageCircle,
  MessageSquareText,
  Presentation,
  QrCode,
  Timer,
  Users,
  X,
} from 'lucide-react';
import type { GradeGrammar, GradeId, MockExamData, SemesterId, UnitData } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { getGradeProfile } from '@/config/gradeProfiles';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ClassroomModeStage, type StageMode } from '@/features/classroom/ClassroomModeStage';
import { ClassroomTimerBar } from '@/features/classroom/ClassroomTimerBar';
import { CLASSROOM_GAMES } from './games/registry';
import { TeacherGamesHub } from './games/TeacherGamesHub';
import { RandomNamePicker } from './RandomNamePicker';
import { TeacherAssignQrPanel } from './TeacherAssignQrPanel';
import { GrammarProjectorModal } from './GrammarProjectorModal';
import { ExamProjectorModal } from './ExamProjectorModal';
import { getCalendarDefaultSemester, useTeacherSession } from './useTeacherSession';
import { lockPageScroll } from '@/lib/ui/scrollLock';
import { cn } from '@/lib/cn';

type TeacherTab = 'present' | 'games' | 'assign';

export interface TeacherExamSummary {
  id: string;
  titleVi: string;
  semester: SemesterId;
  durationMinutes: number;
}

export interface TeacherGradeOption {
  id: GradeId;
  nameVi: string;
}

export interface TeacherGradeBundle {
  gradeId: GradeId;
  nameVi: string;
  units: UnitData[];
  exams: TeacherExamSummary[];
  examPapers: MockExamData[];
  grammar: GradeGrammar | null;
}

export function TeacherDashboardClient({
  gradeBundle,
  gradeOptions,
}: {
  gradeBundle: TeacherGradeBundle;
  gradeOptions: TeacherGradeOption[];
}) {
  const router = useRouter();
  const { session, hydrated, setTeachingContext } = useTeacherSession();
  const selectedGradeId = gradeBundle.gradeId;
  const profile = getGradeProfile(selectedGradeId);
  const units = useMemo(() => gradeBundle.units, [gradeBundle.units]);

  const [semester, setSemester] = useState<'hk1' | 'hk2'>('hk1');
  const [selectedUnitId, setSelectedUnitId] = useState(units[0]?.id ?? 'unit-01');
  const [tab, setTab] = useState<TeacherTab>('present');
  const [presentStageMode, setPresentStageMode] = useState<StageMode | null>(null);
  const [showTimer, setShowTimer] = useState(false);
  const [showNamePickerModal, setShowNamePickerModal] = useState(false);
  const [showGrammarModal, setShowGrammarModal] = useState(false);
  const [showExamProjector, setShowExamProjector] = useState(false);
  const restoredGradeRef = useRef<GradeId | null>(null);

  // Tự khôi phục Học kỳ & Unit đang dạy cho khối hiện tại (hoặc mặc định theo lịch năm học: tháng 1–5 -> HK2)
  useEffect(() => {
    if (!hydrated || restoredGradeRef.current === selectedGradeId || units.length === 0) return;
    restoredGradeRef.current = selectedGradeId;

    const savedUnitId = session.unitIdByGrade[selectedGradeId];
    const savedUnit = savedUnitId ? units.find((u) => u.id === savedUnitId) : undefined;
    if (savedUnit) {
      setSemester(savedUnit.semester);
      setSelectedUnitId(savedUnit.id);
      return;
    }

    const defaultSem = session.semester ?? getCalendarDefaultSemester();
    setSemester(defaultSem);
    const firstInSem = units.find((u) => u.semester === defaultSem) ?? units[0];
    if (firstInSem) {
      setSelectedUnitId(firstInSem.id);
    }
  }, [hydrated, session.semester, session.unitIdByGrade, selectedGradeId, units]);

  useEffect(() => {
    if (!showNamePickerModal) return;
    const unlock = lockPageScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNamePickerModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showNamePickerModal]);

  const hk1Units = units.filter((u) => u.semester === 'hk1');
  const hk2Units = units.filter((u) => u.semester === 'hk2');
  const hk1Label =
    hk1Units.length > 0
      ? `HK1 (U${hk1Units[0].number}–${hk1Units[hk1Units.length - 1].number})`
      : 'HK1';
  const hk2Label =
    hk2Units.length > 0
      ? `HK2 (U${hk2Units[0].number}–${hk2Units[hk2Units.length - 1].number})`
      : 'HK2';

  const visibleUnits = semester === 'hk1' ? hk1Units : hk2Units;
  const activeUnit = units.find((u) => u.id === selectedUnitId) ?? visibleUnits[0] ?? units[0];
  if (!activeUnit) return null;

  const handleSwitchGrade = (nextGrade: GradeId) => {
    if (nextGrade === selectedGradeId) return;
    router.push(`/teacher/${nextGrade}`);
  };

  const handleSwitchSemester = (nextSem: 'hk1' | 'hk2') => {
    setSemester(nextSem);
    const firstInSem = units.find((u) => u.semester === nextSem);
    if (firstInSem) {
      setSelectedUnitId(firstInSem.id);
      setTeachingContext(selectedGradeId, nextSem, firstInSem.id);
    }
  };

  const handleSelectUnit = (u: UnitData) => {
    setSelectedUnitId(u.id);
    setTeachingContext(selectedGradeId, u.semester, u.id);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Thanh Chọn Bài Dạy & Công cụ Nhanh trên lớp */}
      <SurfaceCard className="p-4 sm:p-5 bg-gradient-to-r from-[#F5F3FF] via-white to-[#EFF6FF] border-[#DDD6FE] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {gradeOptions.length > 1 ? (
                <div className="inline-flex rounded-xl bg-white p-0.5 border border-[#DDD6FE]">
                  {gradeOptions.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleSwitchGrade(g.id)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer transition-colors',
                        selectedGradeId === g.id
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-[#64748B] hover:text-[#1E293B]'
                      )}
                    >
                      {g.nameVi}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="px-3 py-0.5 rounded-full bg-[#7C3AED] text-white font-display font-extrabold text-xs">
                  {gradeBundle.nameVi} • Global Success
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
                  {hk1Label}
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchSemester('hk2')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-display font-bold text-xs cursor-pointer transition-colors',
                    semester === 'hk2' ? 'bg-[#FF8A3D] text-white' : 'text-[#64748B]'
                  )}
                >
                  {hk2Label}
                </button>
              </div>
            </div>
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B] mt-1.5">
              {activeUnit.icon} Unit {activeUnit.number}: {activeUnit.titleEn}{' '}
              <span className="text-base font-bold text-[#64748B]">({activeUnit.titleVi})</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {gradeBundle.grammar && profile.teacher.showGrammarModal && (
              <button
                type="button"
                onClick={() => setShowGrammarModal(true)}
                className="min-h-[42px] px-3.5 rounded-2xl border-2 bg-white text-[#B45309] border-[#FDE047] hover:bg-[#FEFCE8] font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                title={gradeBundle.grammar.titleVi}
              >
                <BookMarked className="w-4 h-4" /> Ngữ pháp cuối kỳ
              </button>
            )}

            {gradeBundle.examPapers.length > 0 && profile.teacher.showExamProjector && (
              <button
                type="button"
                onClick={() => setShowExamProjector(true)}
                className="min-h-[42px] px-3.5 rounded-2xl border-2 bg-white text-[#0369A1] border-[#7DD3FC] hover:bg-[#EFF6FF] font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                title="Chiếu chữa trực tiếp Đề thi thử chuẩn TT27 trên bảng lớp"
              >
                <ClipboardCheck className="w-4 h-4" /> Chữa Đề thi thử ({gradeBundle.examPapers.length})
              </button>
            )}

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

        {/* Lưới chọn nhanh 10 Unit trong học kỳ — nhìn trọn 2 hàng không cần cuộn ngang */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {visibleUnits.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => handleSelectUnit(u)}
              className={cn(
                'px-2.5 py-2 rounded-xl border-2 font-display font-extrabold text-xs text-left truncate cursor-pointer transition-all',
                selectedUnitId === u.id
                  ? 'bg-[#7C3AED] text-white border-[#5B21B6] shadow-xs'
                  : 'bg-white text-[#475569] border-[#E6ECF5] hover:border-[#A78BFA]'
              )}
              title={`Unit ${u.number}: ${u.titleEn} (${u.titleVi})`}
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

      {/* Đúng 3 Trụ cột Cốt lõi của Giáo viên */}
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
            onClick={() => setTab('games')}
            className={cn(
              'min-h-[48px] px-4 py-2 rounded-xl font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-all',
              tab === 'games'
                ? 'bg-[#FF8A3D] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <Gift className="w-5 h-5" />{' '}
            {CLASSROOM_GAMES.length > 1 ? '2. Trò chơi lớp học' : '2. 12 Ô số Bí mật'}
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
          <div
            className={cn(
              'grid grid-cols-1 sm:grid-cols-2 gap-3',
              profile.teacher.presentModes.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-3'
            )}
          >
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
                  mode: 'theory' as const,
                  title: 'Lý thuyết & Ghi vở',
                  subtitle: 'Công thức Hỏi–Đáp cỡ lớn + ví dụ gạch chân + bảng động từ cho HS chép',
                  icon: FileText,
                  cardClass: 'border-[#DDD6FE] hover:border-[#7C3AED] bg-gradient-to-b from-white to-[#F5F3FF]',
                  iconClass: 'bg-[#EDE9FE] text-[#6D28D9]',
                },
                {
                  mode: 'patterns' as const,
                  title: 'Luyện Mẫu câu',
                  subtitle: `${activeUnit.patterns.length} mẫu câu thay tranh + loa SGK + dịch Việt`,
                  icon: MessageSquareText,
                  cardClass: 'border-[#FED7AA] hover:border-[#FF8A3D] bg-gradient-to-b from-white to-[#FFF7ED]',
                  iconClass: 'bg-[#FFEDD5] text-[#EA580C]',
                },
                {
                  mode: 'roleplay' as const,
                  title: 'Hội thoại Đóng vai',
                  subtitle: 'Bật từng câu thoại + tắt tiếng vai A/B cho lớp đọc',
                  icon: MessageCircle,
                  cardClass: 'border-[#BBF7D0] hover:border-[#58CC02] bg-gradient-to-b from-white to-[#F0FDF4]',
                  iconClass: 'bg-[#DCFCE7] text-[#15803D]',
                },
                {
                  mode: 'quiz' as const,
                  title: 'Chữa bài tập',
                  subtitle: `${activeUnit.exercises.length} câu hỏi cỡ lớn + chốt đáp án`,
                  icon: ClipboardCheck,
                  cardClass: 'border-[#A5F3FC] hover:border-[#0EA5E9] bg-gradient-to-b from-white to-[#ECFEFF]',
                  iconClass: 'bg-[#CFFAFE] text-[#0369A1]',
                },
              ]
            )
              .filter((item) => profile.teacher.presentModes.includes(item.mode))
              .map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.mode}
                    type="button"
                    onClick={() => setPresentStageMode(item.mode)}
                    className={cn(
                      'rounded-3xl border-2 p-4 text-left transition-all cursor-pointer active:scale-[0.98] flex flex-col justify-between gap-3.5 shadow-xs',
                      item.cardClass
                    )}
                  >
                    <span className={cn('w-11 h-11 rounded-2xl flex items-center justify-center', item.iconClass)}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-display font-extrabold text-base text-[#1E293B]">
                        {idx + 1}. {item.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#64748B] leading-snug">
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
                  {activeUnit.patterns.map((p) => {
                    const gl = activeUnit.guided?.lessons[p.id];
                    return (
                      <li key={p.id} className="rounded-xl bg-[#FFF7ED] border border-[#FED7AA] px-3 py-2">
                        <span className="font-extrabold text-[#C2410C]">L{p.lesson}:</span>{' '}
                        {gl ? `${gl.question} → ${gl.answer}` : `${p.questionTemplate} → ${p.answerTemplate}`}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </SurfaceCard>
        </div>
      )}

      {tab === 'games' && FEATURE_FLAGS.teacher.mysteryBoxGame && (
        <TeacherGamesHub
          unit={activeUnit}
          allUnits={units}
          examPapers={gradeBundle.examPapers}
          keyboardDisabled={showNamePickerModal}
          onOpenNamePicker={
            FEATURE_FLAGS.teacher.randomNamePicker
              ? () => setShowNamePickerModal(true)
              : undefined
          }
        />
      )}

      {tab === 'assign' && FEATURE_FLAGS.teacher.assignQrBuilder && (
        <TeacherAssignQrPanel unit={activeUnit} exams={gradeBundle.exams} />
      )}

      {/* Fullscreen Classroom Mode Pro */}
      {presentStageMode && (
        <ClassroomModeStage
          unit={activeUnit}
          initialMode={presentStageMode}
          onClose={() => setPresentStageMode(null)}
        />
      )}

      {/* Fullscreen Ngữ pháp cuối kỳ theo từng khối */}
      {showGrammarModal && gradeBundle.grammar && (
        <GrammarProjectorModal
          grammar={gradeBundle.grammar}
          onClose={() => setShowGrammarModal(false)}
        />
      )}

      {/* Fullscreen Chiếu chữa Đề thi thử TT27 */}
      {showExamProjector && gradeBundle.examPapers.length > 0 && (
        <ExamProjectorModal
          exams={gradeBundle.examPapers}
          defaultSemester={semester}
          onClose={() => setShowExamProjector(false)}
        />
      )}

      {/* Modal Quay gọi tên học sinh công bằng */}
      {showNamePickerModal && FEATURE_FLAGS.teacher.randomNamePicker && (
        <div
          className="fixed inset-0 z-[75] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden"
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
              <RandomNamePicker grade={selectedGradeId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
