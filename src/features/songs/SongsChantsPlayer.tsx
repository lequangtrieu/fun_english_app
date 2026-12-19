'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Disc3, Music, Pause, Play, RotateCcw } from 'lucide-react';
import type { SongChantItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { cn } from '@/lib/cn';

interface SongsChantsPlayerProps {
  items: SongChantItem[];
  compact?: boolean;
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function SongsChantsPlayer({ items, compact = false }: SongsChantsPlayerProps) {
  const { recordSongPlayed } = useProgressStore();
  const [semesterFilter, setSemesterFilter] = useState<'all' | 'hk1' | 'hk2'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'song' | 'chant'>('all');
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const countedRef = useRef<Set<string>>(new Set());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const filtered = useMemo(
    () =>
      items.filter(
        (it) =>
          (semesterFilter === 'all' || it.semester === semesterFilter) &&
          (kindFilter === 'all' || it.kind === kindFilter)
      ),
    [items, semesterFilter, kindFilter]
  );

  const activeTrack = items.find((i) => i.id === activeId) ?? filtered[0] ?? items[0];

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const loadAndPlay = (track: SongChantItem, autoPlay = true) => {
    audioManager.stop();
    setActiveId(track.id);
    if (!audioRef.current) return;
    audioRef.current.src = getMediaUrl(track.audioUrl);
    audioRef.current.currentTime = 0;
    setCurrentTime(0);
    if (autoPlay) {
      void audioRef.current
        .play()
        .then(() => {
          setPlaying(true);
          if (!countedRef.current.has(track.id)) {
            countedRef.current.add(track.id);
            recordSongPlayed();
          }
        })
        .catch(() => setPlaying(false));
    }
  };

  const togglePlayPause = () => {
    if (!activeTrack || !audioRef.current) return;
    audioManager.stop();
    if (!audioRef.current.src || !audioRef.current.src.includes(activeTrack.audioUrl)) {
      loadAndPlay(activeTrack, true);
      return;
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      void audioRef.current
        .play()
        .then(() => {
          setPlaying(true);
          if (!countedRef.current.has(activeTrack.id)) {
            countedRef.current.add(activeTrack.id);
            recordSongPlayed();
          }
        })
        .catch(() => setPlaying(false));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  if (!activeTrack) return null;

  return (
    <div className="space-y-4">
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? activeTrack.durationSeconds)}
        onEnded={() => setPlaying(false)}
      />

      {/* Now Playing Stage Card */}
      <SurfaceCard className="bg-gradient-to-br from-[#FDF2F8] via-white to-[#EFF6FF] border-[#FBCFE8] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {/* Spinning Record Icon */}
          <div
            className={cn(
              'w-20 h-20 rounded-full flex items-center justify-center text-white shadow-md shrink-0 mx-auto sm:mx-0 border-4 border-white',
              activeTrack.kind === 'song'
                ? 'bg-gradient-to-br from-[#EC4899] to-[#8B5CF6]'
                : 'bg-gradient-to-br from-[#FF8A3D] to-[#F59E0B]',
              playing && 'motion-safe:animate-spin'
            )}
            style={playing ? { animationDuration: '5s' } : undefined}
          >
            <Disc3 className="w-10 h-10" />
          </div>

          <div className="flex-1 text-center sm:text-left min-w-0 space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full font-display font-extrabold text-xs',
                  activeTrack.kind === 'song'
                    ? 'bg-[#FCE7F3] text-[#BE185D]'
                    : 'bg-[#FFEDD5] text-[#C2410C]'
                )}
              >
                {activeTrack.kind === 'song' ? '🎵 Let’s Sing (Bài hát)' : '🥁 Let’s Chant (Bài vè)'}
              </span>
              <span className="text-xs font-extrabold text-[#64748B]">
                Unit {activeTrack.unitNumber} • Lesson {activeTrack.lesson}
              </span>
            </div>
            <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B] truncate">
              {activeTrack.icon} {activeTrack.titleEn}
            </h3>
            <p className="text-sm font-semibold text-[#64748B]">{activeTrack.titleVi}</p>
          </div>

          <div className="flex items-center justify-center gap-2 shrink-0">
            <button
              type="button"
              onClick={togglePlayPause}
              className="min-h-[54px] px-6 rounded-2xl bg-[#EC4899] hover:bg-[#DB2777] text-white border-b-4 border-[#9D174D] font-display font-extrabold text-base inline-flex items-center gap-2 cursor-pointer active:translate-y-[2px]"
            >
              {playing ? (
                <>
                  <Pause className="w-5 h-5 fill-white" /> Tạm dừng
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-white" /> Phát nhạc
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => loadAndPlay(activeTrack, true)}
              title="Phát lại từ đầu"
              className="w-12 h-12 rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#EC4899] flex items-center justify-center text-[#475569] cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrubber */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-extrabold text-[#64748B] w-9 text-right">
            {fmtTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(1, duration || activeTrack.durationSeconds)}
            value={Math.min(currentTime, duration || activeTrack.durationSeconds)}
            onChange={handleSeek}
            aria-label="Thanh tua bài hát"
            className="flex-1 accent-[#EC4899] cursor-pointer h-2"
          />
          <span className="text-xs font-extrabold text-[#64748B] w-9">
            {fmtTime(duration || activeTrack.durationSeconds)}
          </span>
        </div>

        {/* Clean Kid-Friendly Lyrics Box */}
        <div className="rounded-2xl bg-white/95 border-2 border-[#FBCFE8] p-4 sm:p-5 space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D] inline-flex items-center gap-1">
            <Music className="w-3.5 h-3.5" /> Lời bài hát / bài vè chuẩn SGK (hát theo nhé!):
          </p>
          <div className="space-y-1.5">
            {activeTrack.lyrics.map((line, i) => (
              <p
                key={i}
                className="font-display font-bold text-base sm:text-xl text-[#1E293B] leading-relaxed"
              >
                {line}
              </p>
            ))}
          </div>
        </div>
      </SurfaceCard>

      {/* Track List Selector */}
      {compact ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {items.map((tr) => {
            const active = tr.id === activeTrack.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => loadAndPlay(tr, true)}
                className={cn(
                  'rounded-2xl border-2 p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-all',
                  active
                    ? 'bg-[#FDF2F8] border-[#EC4899]'
                    : 'bg-white border-[#E6ECF5] hover:border-[#F9A8D4]'
                )}
              >
                <div className="min-w-0">
                  <span className="text-xs font-extrabold text-[#BE185D]">
                    {tr.kind === 'song' ? '🎵 Bài hát (Let’s sing)' : '🥁 Bài vè (Let’s chant)'}
                  </span>
                  <p className="font-display font-extrabold text-base text-[#1E293B] truncate">
                    {tr.titleEn}
                  </p>
                </div>
                <span className="w-10 h-10 rounded-xl bg-[#FCE7F3] text-[#BE185D] flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-[#BE185D]" />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex bg-white p-1 rounded-2xl border-2 border-[#E6ECF5]">
              {(
                [
                  { id: 'all', label: `Tất cả (${items.length})` },
                  { id: 'hk1', label: 'HK1 (U1–10)' },
                  { id: 'hk2', label: 'HK2 (U11–20)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSemesterFilter(f.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer',
                    semesterFilter === f.id ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="inline-flex bg-white p-1 rounded-2xl border-2 border-[#E6ECF5]">
              {(
                [
                  { id: 'all', label: 'Nhạc & Vè' },
                  { id: 'song', label: '🎵 Bài hát' },
                  { id: 'chant', label: '🥁 Bài vè' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setKindFilter(f.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer',
                    kindFilter === f.id ? 'bg-[#EC4899] text-white' : 'text-[#64748B]'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filtered.map((tr) => {
              const active = tr.id === activeTrack.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => loadAndPlay(tr, true)}
                  className={cn(
                    'rounded-2xl border-2 p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-all',
                    active
                      ? 'bg-[#FDF2F8] border-[#EC4899] shadow-xs'
                      : 'bg-white border-[#E6ECF5] hover:border-[#F9A8D4]'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl shrink-0">{tr.icon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">
                          U{tr.unitNumber}
                        </span>
                        <span className="text-xs font-extrabold text-[#BE185D]">
                          {tr.kind === 'song' ? '🎵 Song' : '🥁 Chant'}
                        </span>
                      </div>
                      <p className="font-display font-extrabold text-base text-[#1E293B] truncate">
                        {tr.titleEn}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#64748B] shrink-0">
                    {fmtTime(tr.durationSeconds)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
