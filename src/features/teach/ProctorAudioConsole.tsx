'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Play, Square, Volume2, Eye, EyeOff, Turtle } from 'lucide-react';
import type { MockExamData } from '@/types/schema';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

interface ProctorClip {
  id: string;
  shortLabel: string;
  taskLabel: string;
  audioUrl: string;
  transcript: string;
}

export function ProctorAudioConsole({ exam }: { exam: MockExamData }) {
  const [rate, setRate] = useState<1.0 | 0.8>(1.0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoStatus, setAutoStatus] = useState<string | null>(null);
  const [showScripts, setShowScripts] = useState(false);

  const runTokenRef = useRef(0);

  const clips = useMemo<ProctorClip[]>(() => {
    const out: ProctorClip[] = [];
    const listening = exam.sections.find((s) => s.id === 'listening');
    if (!listening) return out;
    let qNum = 0;
    for (const task of listening.tasks) {
      const taskShort = task.instructionEn.split('.')[0] || 'Listening';
      for (const q of task.questions) {
        qNum += 1;
        if ('audioUrl' in q && q.audioUrl) {
          const isNumber = q.kind === 'listen_number';
          out.push({
            id: q.id,
            shortLabel: isNumber ? `Q${qNum}–${qNum + q.items.length - 1} (Đánh số)` : `Q${qNum}`,
            taskLabel: taskShort,
            audioUrl: q.audioUrl,
            transcript: ('transcript' in q && q.transcript) || '',
          });
          if (isNumber) {
            qNum += q.items.length - 1;
          }
        }
      }
    }
    return out;
  }, [exam]);

  const stopAll = () => {
    runTokenRef.current += 1;
    audioManager.stop();
    setAutoRunning(false);
    setPlayingId(null);
    setAutoStatus(null);
  };

  // Stop playback when switching exam or unmounting
  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
      audioManager.stop();
    };
  }, [exam.id]);

  const playClipPromise = (clip: ProctorClip, speed: 1.0 | 0.8): Promise<void> =>
    new Promise((resolve) => {
      void audioManager.playClip(clip.audioUrl, {
        rate: speed,
        fallbackText: clip.transcript,
        onStart: () => setPlayingId(clip.id),
        onEnd: () => {
          setPlayingId((cur) => (cur === clip.id ? null : cur));
          resolve();
        },
        onError: () => {
          setPlayingId((cur) => (cur === clip.id ? null : cur));
          resolve();
        },
      });
    });

  const waitMs = (ms: number, token: number): Promise<boolean> =>
    new Promise((resolve) => {
      window.setTimeout(() => resolve(runTokenRef.current === token), ms);
    });

  const handlePlaySingle = (clip: ProctorClip) => {
    stopAll();
    void playClipPromise(clip, rate);
  };

  const handleAutoPlayAll = async () => {
    if (autoRunning) {
      stopAll();
      return;
    }
    const token = ++runTokenRef.current;
    setAutoRunning(true);

    for (let i = 0; i < clips.length; i++) {
      if (runTokenRef.current !== token) break;
      const clip = clips[i];

      // Pass 1
      setAutoStatus(`🔊 Đang phát ${clip.shortLabel} (${clip.taskLabel}) — Lượt 1/2`);
      await playClipPromise(clip, rate);
      if (runTokenRef.current !== token) break;

      setAutoStatus(`⏱️ Nghỉ 2 giây trước khi đọc lại ${clip.shortLabel}...`);
      if (!(await waitMs(2000, token))) break;

      // Pass 2
      setAutoStatus(`🔊 Đang phát ${clip.shortLabel} (${clip.taskLabel}) — Lượt 2/2`);
      await playClipPromise(clip, rate);
      if (runTokenRef.current !== token) break;

      if (i < clips.length - 1) {
        setAutoStatus(`⏱️ Nghỉ 4 giây cho học sinh điền đáp án ${clip.shortLabel}...`);
        if (!(await waitMs(4000, token))) break;
      }
    }

    if (runTokenRef.current === token) {
      setAutoRunning(false);
      setPlayingId(null);
      setAutoStatus('✅ Đã phát xong toàn bộ Phần Nghe (Listening 3.0đ)!');
    }
  };

  if (clips.length === 0) return null;

  return (
    <SurfaceCard className="no-print border-[#A78BFA]/60 bg-gradient-to-br from-[#F5F3FF] via-white to-[#EFF6FF] space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </span>
          <div>
            <h4 className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
              Bảng phát Audio Giám thị — {exam.title}
            </h4>
            <p className="text-xs font-semibold text-[#64748B]">
              Phát loa trực tiếp cho học sinh làm đề giấy trên lớp (tự ẩn khi in A4)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRate((r) => (r === 1.0 ? 0.8 : 1.0))}
            className={cn(
              'min-h-[38px] px-3 rounded-xl border-2 font-display font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer',
              rate === 0.8
                ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534]'
                : 'bg-white border-[#E6ECF5] text-[#475569]'
            )}
          >
            <Turtle className="w-4 h-4" /> Tốc độ: {rate === 1.0 ? 'Chuẩn 1.0x' : 'Chậm 0.8x'}
          </button>

          <button
            type="button"
            onClick={() => setShowScripts((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl border-2 border-[#E6ECF5] bg-white font-display font-extrabold text-xs text-[#475569] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {showScripts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showScripts ? 'Ẩn lời băng' : 'Xem lời băng'}
          </button>

          <KidButton
            variant={autoRunning ? 'danger' : 'success'}
            size="sm"
            onClick={() => void handleAutoPlayAll()}
          >
            {autoRunning ? (
              <>
                <Square className="w-4 h-4" /> Dừng phát tự động
              </>
            ) : (
              <>
                <Play className="w-4 h-4" /> Phát trọn Phần Nghe (2 lượt/câu)
              </>
            )}
          </KidButton>
        </div>
      </div>

      {autoStatus && (
        <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#93C5FD] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#1D4ED8] flex items-center justify-between gap-2">
          <span>{autoStatus}</span>
          {autoRunning && (
            <button
              type="button"
              onClick={stopAll}
              className="text-xs underline text-[#DC2626] cursor-pointer"
            >
              Dừng
            </button>
          )}
        </div>
      )}

      {/* Individual Quick-Play Buttons */}
      <div className="flex flex-wrap gap-2">
        {clips.map((clip) => {
          const active = playingId === clip.id;
          return (
            <button
              key={clip.id}
              type="button"
              onClick={() => handlePlaySingle(clip)}
              className={cn(
                'min-h-[40px] px-3 py-1.5 rounded-xl border-2 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all',
                active
                  ? 'bg-[#7C3AED] text-white border-[#6D28D9] ring-4 ring-[#7C3AED]/20'
                  : 'bg-white text-[#1E293B] border-[#DDD6FE] hover:border-[#7C3AED]'
              )}
            >
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>{clip.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {showScripts && (
        <div className="rounded-2xl bg-white border-2 border-[#E6ECF5] p-3 space-y-1.5 text-xs font-semibold text-[#334155]">
          {clips.map((c) => (
            <p key={c.id}>
              <strong className="text-[#6D28D9]">{c.shortLabel}:</strong> {c.transcript}
            </p>
          ))}
        </div>
      )}
    </SurfaceCard>
  );
}
