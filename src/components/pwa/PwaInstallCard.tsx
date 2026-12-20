'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone, Share, X, CheckCircle2 } from 'lucide-react';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallCard() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(true); // Start hidden until checked on client
  const [isIos, setIsIos] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [installedToast, setInstalledToast] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent || '';
    setIsIos(/iPad|iPhone|iPod/.test(ua));

    if (window.sessionStorage.getItem('funenglish_pwa_dismissed') === '1') {
      setDismissed(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setInstalledToast(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installedToast) {
    return (
      <SurfaceCard className="bg-[#ECFDDF] border-[#86EFAC] py-3 px-4 flex items-center gap-2 text-sm font-extrabold text-[#166534]">
        <CheckCircle2 className="w-5 h-5 text-[#58CC02] shrink-0" />
        Đã cài đặt biểu tượng FunEnglish ra màn hình chính thành công!
      </SurfaceCard>
    );
  }

  if (isStandalone || dismissed) return null;

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      setShowGuide((v) => !v);
      return;
    }
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setInstalledToast(true);
    }
  };

  return (
    <SurfaceCard className="bg-gradient-to-r from-[#F0F9FF] via-white to-[#FEFCE8] border-[#BAE6FD] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="w-11 h-11 rounded-2xl bg-[#1CB0F6] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Smartphone className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-sm sm:text-base text-[#1E293B]">
              Cài biểu tượng FunEnglish ra Màn hình chính điện thoại
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
              Mở học chỉ 1 chạm như App thật, không cần nhớ link — lại tự lưu âm thanh/tranh nghe siêu mượt!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <KidButton variant="primary" size="sm" onClick={() => void handleInstallClick()}>
            <Download className="w-4 h-4" />
            {deferredPrompt ? 'Cài App ngay' : showGuide ? 'Ẩn hướng dẫn' : 'Xem cách cài (2 bước)'}
          </KidButton>
          <button
            type="button"
            onClick={() => {
              setDismissed(true);
              window.sessionStorage.setItem('funenglish_pwa_dismissed', '1');
            }}
            aria-label="Đóng gợi ý cài đặt"
            className="w-9 h-9 rounded-xl border-2 border-[#E6ECF5] bg-white text-[#64748B] hover:text-[#1E293B] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="rounded-2xl bg-white border-2 border-[#E6ECF5] p-3.5 text-xs sm:text-sm font-semibold text-[#334155] space-y-1.5">
          {isIos ? (
            <>
              <p className="font-extrabold text-[#0284C7] flex items-center gap-1.5">
                <Share className="w-4 h-4" /> Trên iPhone / iPad (Safari):
              </p>
              <p>1. Bấm biểu tượng <strong>Chia sẻ (Share ⬆️)</strong> ở thanh dưới màn hình Safari.</p>
              <p>2. Chọn <strong>&ldquo;Thêm vào Màn hình chính&rdquo; (Add to Home Screen)</strong> → bấm <strong>Thêm</strong> là xong!</p>
            </>
          ) : (
            <>
              <p className="font-extrabold text-[#0284C7]">📱 Trên Android (Chrome) / Máy tính:</p>
              <p>1. Bấm dấu <strong>3 chấm (⋮)</strong> góc trên bên phải trình duyệt Chrome.</p>
              <p>2. Chọn <strong>&ldquo;Thêm vào màn hình chính&rdquo;</strong> hoặc <strong>&ldquo;Cài đặt ứng dụng&rdquo;</strong> là xong!</p>
            </>
          )}
        </div>
      )}
    </SurfaceCard>
  );
}
