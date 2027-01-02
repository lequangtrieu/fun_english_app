'use client';

import React, { useState } from 'react';
import { UserRound, Check } from 'lucide-react';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { KidButton } from '@/components/ui/KidButton';

export function QuickStudentBadge() {
  const { progress, updateProfile } = useProgressStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(progress.profile.displayName);
  const [cls, setCls] = useState(progress.profile.className);

  const hasProfile = Boolean(progress.profile.displayName);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(name || 'Bạn nhỏ', cls);
    setEditing(false);
  };

  return (
    <div className="rounded-3xl bg-white border-2 border-[#E6ECF5] p-5 shadow-sm space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#FEFCE8] border-2 border-[#FDE047] flex items-center justify-center text-2xl">
          🦉
        </div>
        <div>
          <p className="font-display font-extrabold text-lg text-[#1E293B]">
            {hasProfile ? `Xin chào, ${progress.profile.displayName}!` : 'Góc của Bé'}
          </p>
          <p className="text-sm font-bold text-[#64748B]">
            {progress.profile.className ? `Lớp ${progress.profile.className}` : 'Không cần mật khẩu'}
          </p>
        </div>
      </div>

      {!editing ? (
        <KidButton
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={() => {
            setName(progress.profile.displayName);
            setCls(progress.profile.className);
            setEditing(true);
          }}
        >
          <UserRound className="w-4 h-4" />
          {hasProfile ? 'Đổi tên / lớp' : 'Nhập tên để lưu sao'}
        </KidButton>
      ) : (
        <form onSubmit={handleSave} className="space-y-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên của con (vd: Minh Anh)"
            className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#CBD5E1] text-base font-bold focus:outline-none focus:border-[#1CB0F6]"
          />
          <input
            type="text"
            value={cls}
            onChange={(e) => setCls(e.target.value)}
            placeholder="Lớp (vd: 5A, 4B...)"
            className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#CBD5E1] text-base font-bold focus:outline-none focus:border-[#1CB0F6]"
          />
          <KidButton type="submit" variant="success" size="sm" className="w-full">
            <Check className="w-4 h-4" /> Lưu ngay
          </KidButton>
        </form>
      )}
    </div>
  );
}
