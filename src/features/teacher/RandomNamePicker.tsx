'use client';

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Edit3, Plus, RotateCcw, Sparkles, Trash2, Users } from 'lucide-react';
import type { GradeId } from '@/types/schema';
import { getGradeNumber } from '@/config/gradeProfiles';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { useTeacherSession } from './useTeacherSession';
import { cn } from '@/lib/cn';

const STORAGE_KEY = 'funenglish_teacher_rosters_v1';

interface ClassRoster {
  id: string;
  name: string;
  students: string[];
}

const DEFAULT_ROSTERS: ClassRoster[] = [
  {
    id: '5a',
    name: 'Lớp 5A (Mẫu)',
    students: [
      'Nguyễn Minh Anh',
      'Trần Gia Bảo',
      'Lê Hoàng Nam',
      'Phạm Khánh Linh',
      'Vũ Đức Duy',
      'Đỗ Ngọc Hân',
      'Bùi Nhật Minh',
      'Hoàng Thảo Vy',
      'Ngô Tuấn Kiệt',
      'Đặng Bảo Ngọc',
    ],
  },
];

const TEAM_QUICK_BTNS = [
  { id: 0, name: 'Tổ 1', emoji: '🔵', cls: 'border-[#BAE6FD] bg-[#EFF6FF] text-[#0369A1] hover:bg-[#DBEAFE]' },
  { id: 1, name: 'Tổ 2', emoji: '🟠', cls: 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C] hover:bg-[#FFEDD5]' },
  { id: 2, name: 'Tổ 3', emoji: '🟢', cls: 'border-[#BBF7D0] bg-[#ECFDDF] text-[#15803D] hover:bg-[#DCFCE7]' },
  { id: 3, name: 'Tổ 4', emoji: '🟣', cls: 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9] hover:bg-[#EDE9FE]' },
];

export function RandomNamePicker({ grade }: { grade?: GradeId } = {}) {
  const gradeNum = grade ? getGradeNumber(grade) : 5;
  const {
    session,
    hydrated,
    recordCalledName,
    clearCalledNames,
    setActiveRosterId,
    adjustTeamScore,
  } = useTeacherSession();
  const [rosters, setRosters] = useState<ClassRoster[]>(DEFAULT_ROSTERS);
  const [activeId, setActiveId] = useState<string>('5a');
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftList, setDraftList] = useState('');
  const [noRepeat, setNoRepeat] = useState(true);
  const [picking, setPicking] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [awardedTeamIdx, setAwardedTeamIdx] = useState<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ClassRoster[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRosters(parsed);
          setActiveId((prev) => (parsed.some((r) => r.id === prev) ? prev : parsed[0].id));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Khôi phục đúng lớp đang dạy trong phiên (không bị nhảy về lớp đầu tiên khi đóng/mở modal R)
  useEffect(() => {
    if (!hydrated || !session.activeRosterId) return;
    if (rosters.some((r) => r.id === session.activeRosterId)) {
      setActiveId(session.activeRosterId);
    }
  }, [hydrated, session.activeRosterId, rosters]);

  const persistRosters = (next: ClassRoster[]) => {
    setRosters(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const activeRoster = rosters.find((r) => r.id === activeId) ?? rosters[0];
  const calledNames = session.calledNamesByRoster[activeRoster.id] ?? [];
  const remainingPool = noRepeat
    ? activeRoster.students.filter((s) => !calledNames.includes(s))
    : activeRoster.students;

  const startEditCurrent = () => {
    setDraftName(activeRoster.name);
    setDraftList(activeRoster.students.join('\n'));
    setEditing(true);
  };

  const handleAddClass = () => {
    const newId = `cls-${Date.now()}`;
    const created: ClassRoster = {
      id: newId,
      name: `Lớp ${gradeNum}${String.fromCharCode(65 + (rosters.length % 26))}`,
      students: ['Học sinh 1', 'Học sinh 2', 'Học sinh 3', 'Học sinh 4'],
    };
    const next = [...rosters, created];
    persistRosters(next);
    setActiveId(newId);
    setActiveRosterId(newId);
    clearCalledNames(newId);
    setDisplayName(null);
    setDraftName(created.name);
    setDraftList(created.students.join('\n'));
    setEditing(true);
  };

  const handleSaveEdit = () => {
    const cleaned = draftList
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (cleaned.length === 0) return;

    const next = rosters.map((r) =>
      r.id === activeRoster.id
        ? { ...r, name: draftName.trim() || r.name, students: cleaned }
        : r
    );
    persistRosters(next);
    clearCalledNames(activeRoster.id);
    setDisplayName(null);
    setEditing(false);
  };

  const handleDeleteCurrent = () => {
    if (rosters.length <= 1) return;
    const next = rosters.filter((r) => r.id !== activeRoster.id);
    persistRosters(next);
    setActiveId(next[0].id);
    setActiveRosterId(next[0].id);
    setDisplayName(null);
    setEditing(false);
  };

  const handlePick = () => {
    if (picking) return;
    const pool = remainingPool.length > 0 ? remainingPool : activeRoster.students;
    if (pool.length === 0) return;
    if (remainingPool.length === 0 && noRepeat) {
      clearCalledNames(activeRoster.id);
    }

    setPicking(true);
    setAwardedTeamIdx(null);
    let ticks = 0;
    const totalTicks = 18;
    const winner = pool[Math.floor(Math.random() * pool.length)];

    const interval = window.setInterval(() => {
      ticks += 1;
      const rand = pool[Math.floor(Math.random() * pool.length)];
      setDisplayName(rand);
      if (ticks % 2 === 0) audioManager.playSfx('pop');

      if (ticks >= totalTicks) {
        window.clearInterval(interval);
        setDisplayName(winner);
        setPicking(false);
        if (noRepeat) {
          recordCalledName(activeRoster.id, winner);
        }
        audioManager.playSfx('celebrate');
        void confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
      }
    }, 85);
  };

  return (
    <div className="space-y-4">
      {/* Class Roster Selector */}
      <SurfaceCard className="p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] inline-flex items-center gap-1.5">
              <Users className="w-5 h-5 text-[#1CB0F6]" /> Danh sách lớp:
            </span>
            {rosters.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setActiveId(r.id);
                  setActiveRosterId(r.id);
                  setDisplayName(null);
                  setAwardedTeamIdx(null);
                  setEditing(false);
                }}
                className={cn(
                  'px-3 py-1 rounded-xl border-2 font-display font-extrabold text-xs sm:text-sm cursor-pointer',
                  r.id === activeRoster.id
                    ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                    : 'bg-white text-[#475569] border-[#E6ECF5]'
                )}
              >
                {r.name} ({r.students.length})
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddClass}
              className="px-2.5 py-1 rounded-xl border-2 border-dashed border-[#94A3B8] text-xs font-extrabold text-[#475569] hover:border-[#1CB0F6] hover:text-[#1CB0F6] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm lớp
            </button>
          </div>

          <button
            type="button"
            onClick={startEditCurrent}
            className="px-3 py-1.5 rounded-xl bg-[#F8FAFC] border-2 border-[#E6ECF5] hover:border-[#1CB0F6] text-xs sm:text-sm font-extrabold text-[#475569] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" /> Sửa danh sách HS
          </button>
        </div>

        {editing && (
          <div className="rounded-2xl bg-[#F8FAFC] border-2 border-[#BAE6FD] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder={`Tên lớp (vd: Lớp ${gradeNum}A)`}
                className="px-3 py-2 rounded-xl border-2 border-[#CBD5E1] bg-white font-display font-bold text-base focus:border-[#1CB0F6] focus:outline-none"
              />
              {rosters.length > 1 && (
                <button
                  type="button"
                  onClick={handleDeleteCurrent}
                  className="text-xs font-extrabold text-[#E11D48] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Xóa lớp này
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#64748B] mb-1">
                Dán danh sách học sinh (mỗi dòng 1 tên — chỉ lưu cục bộ trên máy cô/thầy):
              </label>
              <textarea
                rows={6}
                value={draftList}
                onChange={(e) => setDraftList(e.target.value)}
                className="w-full p-3 rounded-xl border-2 border-[#CBD5E1] bg-white font-semibold text-sm focus:border-[#1CB0F6] focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <KidButton variant="success" size="sm" onClick={handleSaveEdit}>
                Lưu danh sách
              </KidButton>
              <KidButton variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Hủy
              </KidButton>
            </div>
          </div>
        )}
      </SurfaceCard>

      {/* Giant Projector Name Picker Stage */}
      <SurfaceCard className="text-center p-5 sm:p-8 bg-gradient-to-b from-[#EFF6FF] via-white to-[#FEFCE8] border-[#BAE6FD] space-y-5">
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm font-bold text-[#475569]">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none bg-white px-3.5 py-1.5 rounded-full border border-[#E6ECF5]">
            <input
              type="checkbox"
              checked={noRepeat}
              onChange={(e) => setNoRepeat(e.target.checked)}
              className="w-4 h-4 accent-[#1CB0F6]"
            />
            <span>Không gọi lặp lại (tự nhớ suốt tiết học)</span>
          </label>
          <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#E6ECF5]">
            Còn lại: <strong className="text-[#1CB0F6]">{remainingPool.length}</strong> /{' '}
            {activeRoster.students.length} bạn
          </span>
        </div>

        {/* Big Name Spotlight Box */}
        <div
          className={cn(
            'max-w-2xl mx-auto min-h-[140px] sm:min-h-[175px] rounded-3xl bg-white border-4 flex flex-col items-center justify-center p-5 shadow-md transition-all',
            picking
              ? 'border-[#FF8A3D] scale-[1.02]'
              : displayName
                ? 'border-[#58CC02] bg-gradient-to-b from-white to-[#F7FEE7]'
                : 'border-[#E6ECF5]'
          )}
        >
          {displayName ? (
            <>
              <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#16A34A] mb-1">
                {picking ? '🎲 Đang chọn ngẫu nhiên...' : '🎉 MỜI BẠN LÊN BẢNG / TRẢ LỜI:'}
              </span>
              <p className="font-display font-extrabold text-4xl sm:text-5xl text-[#1E293B] leading-tight break-words">
                {displayName}
              </p>
            </>
          ) : (
            <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#94A3B8]">
              🎯 Bấm nút bên dưới để quay gọi tên!
            </p>
          )}
        </div>

        {/* Cộng nhanh +1 điểm Tổ ngay sau khi gọi tên HS */}
        {displayName && !picking && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-extrabold text-[#64748B]">Cộng nhanh +1 điểm:</span>
            {TEAM_QUICK_BTNS.slice(0, session.teamCount).map((team) => (
              <button
                key={team.id}
                type="button"
                onClick={() => {
                  adjustTeamScore(team.id, 1);
                  audioManager.playSfx('correct');
                  setAwardedTeamIdx(team.id);
                }}
                className={cn(
                  'min-h-[38px] px-3 py-1.5 rounded-xl border-2 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95',
                  team.cls
                )}
              >
                <span>{team.emoji}</span>
                <span>+1 {team.name}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-white/80 text-xs">
                  {session.teamScores[team.id]}đ
                </span>
              </button>
            ))}
            {awardedTeamIdx !== null && (
              <span className="text-xs font-extrabold text-[#16A34A]">
                ✓ Đã cộng cho {TEAM_QUICK_BTNS[awardedTeamIdx].name}!
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <KidButton variant="primary" size="lg" disabled={picking} onClick={handlePick}>
            <Sparkles className="w-5 h-5" />{' '}
            {picking
              ? 'Đang quay...'
              : remainingPool.length === 0 && noRepeat
                ? 'Hết vòng — Quay lượt mới!'
                : 'Quay gọi tên ngay!'}
          </KidButton>

          {calledNames.length > 0 && (
            <KidButton
              variant="ghost"
              size="md"
              onClick={() => {
                clearCalledNames(activeRoster.id);
                setDisplayName(null);
              }}
            >
              <RotateCcw className="w-4 h-4" /> Đặt lại vòng ({calledNames.length} bạn đã gọi)
            </KidButton>
          )}
        </div>

        {calledNames.length > 0 && (
          <div className="pt-3 border-t-2 border-[#E6ECF5] text-left max-w-2xl mx-auto">
            <p className="text-xs font-extrabold text-[#64748B] uppercase mb-2">
              Các bạn đã được gọi trong tiết học này:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {calledNames.map((n, i) => (
                <span
                  key={`${n}-${i}`}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#BBF7D0] text-xs font-bold text-[#166534]"
                >
                  {i + 1}. {n}
                </span>
              ))}
            </div>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
