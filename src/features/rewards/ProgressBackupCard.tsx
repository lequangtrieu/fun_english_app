'use client';

import React, { useRef, useState } from 'react';
import { Copy, Check, Download, Upload, ShieldCheck, RefreshCw } from 'lucide-react';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';

function encodeBackupCode(obj: unknown): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return `FE1:${btoa(bin)}`;
}

export function ProgressBackupCard({
  onFeedback,
}: {
  onFeedback: (msg: string, celebrate?: boolean) => void;
}) {
  const { progress, importProgress } = useProgressStore();
  const [copied, setCopied] = useState(false);
  const [showRestore, setShowRestore] = useState(false);
  const [restoreInput, setRestoreInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopyCode = async () => {
    try {
      const code = encodeBackupCode(progress);
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onFeedback('📋 Đã copy Mã sao lưu! Gửi vào "Cloud của tôi" trên Zalo để cất giữ nhé.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onFeedback('Trình duyệt chặn copy tự động — hãy bấm "Tải file sao lưu (.json)" nhé!');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const nameSlug = (progress.profile.displayName || 'funenglish')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const today = new Date();
    const dateStamp = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
    a.href = url;
    a.download = `funenglish-backup-${nameSlug || 'be'}-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onFeedback('💾 Đã tải file sao lưu (.json) về máy thành công!');
  };

  const handleRestoreText = () => {
    const res = importProgress(restoreInput);
    onFeedback(res.message, res.ok);
    if (res.ok) {
      setRestoreInput('');
      setShowRestore(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importProgress(text);
      onFeedback(res.message, res.ok);
      if (res.ok) setShowRestore(false);
    } catch {
      onFeedback('Không đọc được file sao lưu. Vui lòng thử lại nhé!');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <SurfaceCard className="bg-gradient-to-br from-[#F8FAFC] to-white border-[#CBD5E1] space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
              Sao lưu &amp; Chuyển tiến độ sang điện thoại khác
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
              Vì FunEnglish không cần tạo tài khoản, phụ huynh có thể lưu nhanh Sao ⭐, Xu 🪙, Streak 🔥 và Avatar để không bị mất khi đổi máy.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <KidButton variant="primary" size="sm" onClick={handleCopyCode}>
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Đã copy mã sao lưu!' : 'Copy mã sao lưu (gửi Zalo)'}
        </KidButton>

        <KidButton variant="secondary" size="sm" onClick={handleDownloadJson}>
          <Download className="w-4 h-4" /> Tải file (.json)
        </KidButton>

        <KidButton
          variant="secondary"
          size="sm"
          onClick={() => setShowRestore((v) => !v)}
        >
          <RefreshCw className="w-4 h-4" />
          {showRestore ? 'Đóng khôi phục' : 'Khôi phục từ máy cũ'}
        </KidButton>
      </div>

      {showRestore && (
        <div className="rounded-2xl bg-[#F1F5F9] border-2 border-[#E2E8F0] p-3.5 space-y-2.5">
          <p className="text-xs font-extrabold text-[#334155]">
            Cách 1: Dán Mã sao lưu (bắt đầu bằng <code className="px-1 py-0.5 rounded bg-white">FE1:...</code>) vào ô bên dưới:
          </p>
          <textarea
            value={restoreInput}
            onChange={(e) => setRestoreInput(e.target.value)}
            rows={3}
            placeholder="Dán mã FE1:... hoặc nội dung file JSON sao lưu tại đây..."
            className="w-full rounded-xl border-2 border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#1E293B] focus:outline-none focus:border-[#1CB0F6]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <KidButton
              variant="primary"
              size="sm"
              onClick={handleRestoreText}
              disabled={!restoreInput.trim()}
            >
              <Check className="w-4 h-4" /> Khôi phục ngay
            </KidButton>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelected}
              className="hidden"
            />
            <KidButton
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4" /> Hoặc chọn file .json
            </KidButton>
          </div>
        </div>
      )}
    </SurfaceCard>
  );
}
