'use client';

import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageSquareShare,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type { UnitData } from '@/types/schema';
import {
  formatSemesterUnitRange,
  getGradeNumber,
  getGradeProfile,
} from '@/config/gradeProfiles';
import type { StageMode } from '@/features/classroom/ClassroomModeStage';
import type { TeacherExamSummary } from './TeacherDashboardClient';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

type AssignScope = 'unit' | 'semester_exam';
type AssignTarget = 'vocab' | 'patterns' | 'practice' | 'all';
type LessonScope = 'all' | '1' | '2';

const PRODUCTION_BASE_URL = 'https://fun-english-app.vercel.app';

const TARGET_OPTIONS: Array<{
  id: AssignTarget;
  label: string;
  desc: string;
  zaloTask: string;
}> = [
  {
    id: 'vocab',
    label: '🃏 Học Từ vựng',
    desc: 'Mở thẳng Thẻ từ 3D + nghe giọng chuẩn SGK',
    zaloTask: 'ôn Từ vựng (nghe và đọc theo thẻ từ)',
  },
  {
    id: 'patterns',
    label: '💬 Học Mẫu câu',
    desc: 'Mở thẳng bảng Ghép mẫu câu & Hội thoại SGK',
    zaloTask: 'ôn Mẫu câu và đọc hội thoại theo giọng SGK',
  },
  {
    id: 'practice',
    label: '✏️ Luyện tập Unit',
    desc: 'Mở thẳng bài tập tự chấm (Cơ bản → Thử thách)',
    zaloTask: 'làm bài tập Luyện tập Unit',
  },
  {
    id: 'all',
    label: '📘 Toàn bộ Unit',
    desc: 'Học trọn vẹn 3 chặng: Từ vựng → Mẫu câu → Bài tập',
    zaloTask: 'ôn trọn bộ Từ vựng, Mẫu câu và làm Bài tập',
  },
];

const PRESENT_MODE_OPTIONS: Array<{ id: StageMode; label: string }> = [
  { id: 'vocab', label: 'Từ vựng' },
  { id: 'theory', label: 'Lý thuyết & Ghi vở' },
  { id: 'patterns', label: 'Mẫu câu' },
  { id: 'roleplay', label: 'Hội thoại' },
  { id: 'quiz', label: 'Chữa bài tập' },
];

export function TeacherAssignQrPanel({
  unit,
  exams = [],
}: {
  unit: UnitData;
  exams?: TeacherExamSummary[];
}) {
  const profile = getGradeProfile(unit.grade);
  const gradeNum = getGradeNumber(unit.grade);
  const hk1Range = formatSemesterUnitRange(unit.grade, 'hk1');
  const hk2Range = formatSemesterUnitRange(unit.grade, 'hk2');
  const hasSpecialScope = profile.student.showSemesterReview || exams.length > 0;
  const availablePresentModes = PRESENT_MODE_OPTIONS.filter((m) =>
    profile.teacher.presentModes.includes(m.id)
  );

  const [scope, setScope] = useState<AssignScope>('unit');
  const [target, setTarget] = useState<AssignTarget>('vocab');
  const [lessonScope, setLessonScope] = useState<LessonScope>('all');
  const [presentMode, setPresentMode] = useState<StageMode>('vocab');
  const [focusMode, setFocusMode] = useState(true);
  const [useProdUrl, setUseProdUrl] = useState(true);
  const [origin, setOrigin] = useState(PRODUCTION_BASE_URL);
  const [selectedSpecial, setSelectedSpecial] = useState<string>('sem:hk2');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedType, setCopiedType] = useState<'none' | 'link' | 'zalo' | 'present'>('none');

  const supportsLessonFilter =
    profile.student.hasLessonFilter && (target === 'vocab' || target === 'patterns');
  const activeLesson = supportsLessonFilter && lessonScope !== 'all' ? lessonScope : null;

  useEffect(() => {
    if (!hasSpecialScope && scope === 'semester_exam') {
      setScope('unit');
    }
  }, [hasSpecialScope, scope]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const baseUrl = useProdUrl ? PRODUCTION_BASE_URL : origin;

  // Xây dựng danh sách lựa chọn Ôn Học kỳ & Đề thi thử TT27 theo từng khối
  const specialTargets = useMemo(() => {
    const items: Array<{
      key: string;
      badge: string;
      label: string;
      path: string;
      fileTag: string;
      zaloHeader: string;
      zaloTask: string;
    }> = [];

    if (profile.student.showSemesterReview) {
      items.push(
        {
          key: 'sem:hk1',
          badge: 'Ôn HK1',
          label: `Ôn tập Học kỳ 1 (${hk1Range})`,
          path: `/${unit.grade}/semester/hk1`,
          fileTag: 'semester_hk1',
          zaloHeader: `📌 ÔN TẬP HỌC KỲ 1 TIẾNG ANH ${gradeNum} (${hk1Range})`,
          zaloTask: 'ôn tổng hợp từ vựng, mẫu câu và kiến thức trọng tâm Học kỳ 1',
        },
        {
          key: 'sem:hk2',
          badge: 'Ôn HK2',
          label: `Ôn tập Học kỳ 2 (${hk2Range})`,
          path: `/${unit.grade}/semester/hk2`,
          fileTag: 'semester_hk2',
          zaloHeader: `📌 ÔN TẬP HỌC KỲ 2 TIẾNG ANH ${gradeNum} (${hk2Range})`,
          zaloTask: 'ôn tổng hợp từ vựng, mẫu câu và kiến thức trọng tâm Học kỳ 2',
        }
      );
    }

    for (const ex of exams) {
      items.push({
        key: `exam:${ex.id}`,
        badge: ex.semester === 'hk1' ? 'Đề CK1' : 'Đề CK2',
        label: `${ex.titleVi} (${ex.durationMinutes} phút)`,
        path: `/${unit.grade}/exams/${ex.id}`,
        fileTag: ex.id,
        zaloHeader: `📝 ĐỀ THI THỬ TIẾNG ANH ${gradeNum} (Chuẩn TT27 — 10 điểm) — ${ex.titleVi}`,
        zaloTask: `làm ${ex.titleVi} có chấm điểm tự động và nghe audio chuẩn SGK (${ex.durationMinutes} phút)`,
      });
    }
    return items;
  }, [unit.grade, gradeNum, hk1Range, hk2Range, profile.student.showSemesterReview, exams]);

  const activeSpecial =
    specialTargets.find((s) => s.key === selectedSpecial) ?? specialTargets[0];

  const studentUrl = useMemo(() => {
    if (scope === 'semester_exam' && activeSpecial) {
      return `${baseUrl}${activeSpecial.path}`;
    }
    const params = new URLSearchParams();
    if (target !== 'all') params.set('tab', target);
    if (activeLesson) params.set('lesson', activeLesson);
    if (focusMode) params.set('focus', '1');
    const qs = params.toString();
    return `${baseUrl}/${unit.grade}/unit/${unit.id}${qs ? `?${qs}` : ''}`;
  }, [scope, activeSpecial, baseUrl, unit.grade, unit.id, target, activeLesson, focusMode]);

  const teacherPresentUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set('mode', presentMode);
    if (lessonScope !== 'all' && presentMode !== 'quiz') {
      params.set('lesson', lessonScope);
    }
    return `${baseUrl}/teacher/present/${unit.grade}/${unit.id}?${params.toString()}`;
  }, [baseUrl, unit.grade, unit.id, presentMode, lessonScope]);

  const selectedOption = TARGET_OPTIONS.find((o) => o.id === target) ?? TARGET_OPTIONS[0];

  const zaloMessage = useMemo(() => {
    if (scope === 'semester_exam' && activeSpecial) {
      return [
        activeSpecial.zaloHeader,
        `👉 Phụ huynh cho con bấm link dưới đây để ${activeSpecial.zaloTask} (mở học ngay, không cần mật khẩu):`,
        studentUrl,
        `⭐ Chúc các con ôn tập thật tốt và đạt điểm cao!`,
      ].join('\n');
    }
    const lessonLabel = activeLesson ? ` — Lesson ${activeLesson}` : '';
    return [
      `📌 BÀI ÔN TẬP TIẾNG ANH ${gradeNum} — Unit ${unit.number}: ${unit.titleEn} (${unit.titleVi})${lessonLabel}`,
      `👉 Phụ huynh cho con bấm link dưới đây để ${selectedOption.zaloTask}${activeLesson ? ` (Lesson ${activeLesson})` : ''} (mở học ngay, không cần mật khẩu):`,
      studentUrl,
      `⭐ Học khoảng 5–10 phút để nhớ bài vững hơn nhé các con!`,
    ].join('\n');
  }, [
    scope,
    activeSpecial,
    gradeNum,
    unit.number,
    unit.titleEn,
    unit.titleVi,
    selectedOption.zaloTask,
    activeLesson,
    studentUrl,
  ]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(studentUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [studentUrl]);

  const copyText = async (text: string, kind: 'link' | 'zalo' | 'present') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType('none'), 2000);
    } catch {
      // Fallback không làm crash nếu trình duyệt chặn clipboard
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    if (scope === 'semester_exam' && activeSpecial) {
      a.download = `FunEnglish_${unit.grade.toUpperCase()}_${activeSpecial.fileTag}.png`;
    } else {
      const lessonSuffix = activeLesson ? `_l${activeLesson}` : '';
      a.download = `FunEnglish_${unit.grade.toUpperCase()}_${unit.id}_${target}${lessonSuffix}.png`;
    }
    a.click();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      {/* Cột trái: Cấu hình bài giao */}
      <SurfaceCard className="lg:col-span-3 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-extrabold text-xl text-[#1E293B]">
              📲 Tạo Link &amp; Mã QR Giao bài về nhà (Zalo)
            </h2>
            <p className="text-sm font-semibold text-[#64748B]">
              {scope === 'unit' ? (
                <>
                  Đang chọn: <strong>Unit {unit.number}: {unit.titleEn}</strong> ({unit.titleVi})
                </>
              ) : (
                <>
                  Đang chọn: <strong>{activeSpecial?.label}</strong>
                </>
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#ECFDDF] text-[#15803D] font-display font-bold text-xs">
            <Sparkles className="w-3.5 h-3.5" /> Mở thẳng trên ĐT phụ huynh
          </span>
        </div>

        {/* Bộ chuyển phạm vi giao bài: chỉ hiện khi khối có Ôn Học kỳ hoặc Đề thi thử */}
        {hasSpecialScope && (
          <div className="grid grid-cols-2 gap-2 bg-[#F8FAFC] p-1 rounded-2xl border-2 border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setScope('unit')}
              className={cn(
                'min-h-[40px] px-3 rounded-xl font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all',
                scope === 'unit'
                  ? 'bg-[#1CB0F6] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              )}
            >
              📘 Giao theo Unit (U{unit.number})
            </button>
            <button
              type="button"
              onClick={() => setScope('semester_exam')}
              className={cn(
                'min-h-[40px] px-3 rounded-xl font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all',
                scope === 'semester_exam'
                  ? 'bg-[#FF8A3D] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              )}
            >
              {exams.length > 0
                ? `📝 Ôn Học kỳ & ${exams.length} Đề thi thử TT27`
                : '📝 Ôn tập Học kỳ 1 & 2'}
            </button>
          </div>
        )}

        {scope === 'unit' ? (
          <>
            {/* Chọn chặng bài giao */}
            <div className="space-y-2">
              <p className="font-display font-bold text-sm text-[#334155]">
                1. Chọn nội dung cần giao cho học sinh:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TARGET_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTarget(opt.id)}
                    className={cn(
                      'p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer',
                      target === opt.id
                        ? 'bg-[#EFF6FF] border-[#1CB0F6] ring-2 ring-[#1CB0F6]/20'
                        : 'bg-white border-[#E6ECF5] hover:border-[#CBD5E1]'
                    )}
                  >
                    <p className="font-display font-extrabold text-base text-[#1E293B]">{opt.label}</p>
                    <p className="text-xs font-semibold text-[#64748B] mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Lọc tùy chọn theo Lesson khi giao Từ vựng hoặc Mẫu câu */}
            {supportsLessonFilter && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="font-display font-bold text-sm text-[#334155]">Phạm vi Lesson:</span>
                <div className="inline-flex rounded-xl bg-[#F8FAFC] p-1 border border-[#E2E8F0] gap-1">
                  {(
                    [
                      { id: 'all' as const, label: 'Cả Unit' },
                      { id: '1' as const, label: 'Lesson 1' },
                      { id: '2' as const, label: 'Lesson 2' },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLessonScope(opt.id)}
                      className={cn(
                        'px-3 py-1 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors',
                        lessonScope === opt.id
                          ? 'bg-[#1CB0F6] text-white'
                          : 'text-[#64748B] hover:text-[#1E293B]'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-2">
            <p className="font-display font-bold text-sm text-[#334155]">
              1. Chọn trang Ôn Học kỳ hoặc Đề thi thử TT27 cần giao:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {specialTargets.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedSpecial(item.key)}
                  className={cn(
                    'p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5',
                    selectedSpecial === item.key
                      ? 'bg-[#FFF7ED] border-[#FF8A3D] ring-2 ring-[#FF8A3D]/20'
                      : 'bg-white border-[#E6ECF5] hover:border-[#CBD5E1]'
                  )}
                >
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-lg font-display font-extrabold text-[11px] shrink-0',
                      item.key.startsWith('sem:')
                        ? 'bg-[#EFF6FF] text-[#0284C7]'
                        : 'bg-[#FEFCE8] text-[#B45309]'
                    )}
                  >
                    {item.badge}
                  </span>
                  <span className="font-display font-bold text-xs sm:text-sm text-[#1E293B] line-clamp-2">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tùy chọn Focus Mode & Domain */}
        <div className="flex flex-wrap gap-3 pt-1">
          {scope === 'unit' && (
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer text-sm font-bold text-[#334155]">
              <input
                type="checkbox"
                checked={focusMode}
                onChange={(e) => setFocusMode(e.target.checked)}
                className="w-4 h-4 accent-[#7C3AED]"
              />
              Bật Chế độ Tập trung (Focus Mode — ẩn nút thừa)
            </label>
          )}

          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer text-sm font-bold text-[#334155]">
            <input
              type="checkbox"
              checked={useProdUrl}
              onChange={(e) => setUseProdUrl(e.target.checked)}
              className="w-4 h-4 accent-[#1CB0F6]"
            />
            Dùng link Production (fun-english-app.vercel.app)
          </label>
        </div>

        {/* Link Học sinh */}
        <div className="space-y-1.5">
          <p className="font-display font-bold text-sm text-[#334155]">2. Đường dẫn giao cho Học sinh:</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={studentUrl}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border-2 border-[#E2E8F0] text-sm font-bold text-[#0F172A] select-all"
            />
            <KidButton
              variant="primary"
              size="sm"
              onClick={() => void copyText(studentUrl, 'link')}
              className="shrink-0"
            >
              {copiedType === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedType === 'link' ? 'Đã chép Link!' : 'Chép Link'}
            </KidButton>
            <a
              href={studentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-3.5 rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] font-display font-bold text-sm text-[#475569] inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <ExternalLink className="w-4 h-4" /> Mở thử
            </a>
          </div>
        </div>

        {/* Mẫu tin nhắn Zalo */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display font-bold text-sm text-[#334155]">
              3. Mẫu tin nhắn gửi nhóm Zalo Phụ huynh:
            </p>
            <button
              type="button"
              onClick={() => void copyText(zaloMessage, 'zalo')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#58CC02] hover:bg-[#46A302] text-white font-display font-bold text-xs cursor-pointer"
            >
              {copiedType === 'zalo' ? <Check className="w-3.5 h-3.5" /> : <MessageSquareShare className="w-3.5 h-3.5" />}
              {copiedType === 'zalo' ? 'Đã chép tin Zalo!' : 'Chép toàn bộ tin Zalo'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-2xl bg-[#FFFDF7] border-2 border-[#FDE68A] p-3.5 text-sm font-sans font-semibold text-[#334155] leading-relaxed">
            {zaloMessage}
          </pre>
        </div>

        {/* Link Chiếu bảng cho Giáo án CV 2345 — hỗ trợ đủ 5 chế độ */}
        {scope === 'unit' && (
          <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display font-bold text-xs uppercase tracking-wider text-[#6D28D9]">
                🔗 Link Chiếu bảng dành riêng cho Giáo án CV 2345 (Chỉ Giáo viên mở được):
              </p>
              <div className="inline-flex flex-wrap gap-1">
                {availablePresentModes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPresentMode(m.id)}
                    className={cn(
                      'px-2 py-0.5 rounded-lg font-display font-bold text-[11px] cursor-pointer transition-colors',
                      presentMode === m.id
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#F5F3FF] text-[#6D28D9] hover:bg-[#EDE9FE]'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={teacherPresentUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] text-xs font-bold text-[#5B21B6] select-all"
              />
              <button
                type="button"
                onClick={() => void copyText(teacherPresentUrl, 'present')}
                className="px-3.5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                {copiedType === 'present' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedType === 'present' ? 'Đã chép!' : 'Chép Link Chiếu bảng'}
              </button>
            </div>
          </div>
        )}
      </SurfaceCard>

      {/* Cột phải: Mã QR tải PNG */}
      <SurfaceCard className="lg:col-span-2 p-5 flex flex-col items-center justify-between gap-4 bg-gradient-to-b from-white to-[#F5F3FF]/50 border-[#DDD6FE]">
        <div className="text-center space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] font-display font-bold text-xs text-[#6D28D9]">
            <QrCode className="w-3.5 h-3.5" /> Mã QR Quét là Học
          </span>
          <h3 className="font-display font-extrabold text-lg text-[#1E293B]">
            {scope === 'unit'
              ? `Unit ${unit.number}: ${unit.titleEn}`
              : activeSpecial?.badge}
          </h3>
          <p className="text-xs font-bold text-[#64748B]">
            {scope === 'unit' ? selectedOption.label : activeSpecial?.label}
          </p>
        </div>

        <div className="p-3 bg-white rounded-3xl border-2 border-[#E2E8F0] shadow-sm">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={`QR Code ${scope === 'unit' ? unit.titleEn : activeSpecial?.label ?? ''}`}
              className="w-56 h-56 sm:w-64 sm:h-64 rounded-xl"
            />
          ) : (
            <div className="w-56 h-56 flex items-center justify-center text-sm font-bold text-[#94A3B8]">
              Đang tạo mã QR...
            </div>
          )}
        </div>

        <div className="w-full space-y-2 text-center">
          <KidButton
            variant="success"
            size="md"
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="w-full"
          >
            <Download className="w-4 h-4" /> Tải ảnh QR (.png) dán Phiếu / Slide
          </KidButton>
          <p className="text-xs font-semibold text-[#64748B]">
            Đồng bộ chuẩn với mã QR sinh tự động từ các phiếu Word trong <code>.agents/</code>.
          </p>
        </div>
      </SurfaceCard>
    </div>
  );
}
