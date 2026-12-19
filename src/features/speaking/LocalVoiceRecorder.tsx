'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, Play, Shield, Sparkles, Square, Volume2 } from 'lucide-react';
import { audioManager } from '@/lib/audio/AudioManager';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { normalizeEnglishAnswer } from '@/lib/scoring/normalize';
import { cn } from '@/lib/cn';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface LocalVoiceRecorderProps {
  targetSentence: string;
  onPracticeDone?: () => void;
}

export function LocalVoiceRecorder({ targetSentence, onPracticeDone }: LocalVoiceRecorderProps) {
  const { recordSpeakingPractice } = useProgressStore();

  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [playingBack, setPlayingBack] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [hasSpeechApi, setHasSpeechApi] = useState(false);
  const [listeningSpeech, setListeningSpeech] = useState(false);
  const [speechFeedback, setSpeechFeedback] = useState<{
    heard: string;
    praise: string;
    great: boolean;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const autoStopTimerRef = useRef<number | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const w = window as unknown as Record<string, unknown>;
      setHasSpeechApi(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    }
  }, []);

  // Reset local recording when switching target sentence
  useEffect(() => {
    return () => {
      if (autoStopTimerRef.current) window.clearTimeout(autoStopTimerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    setSpeechFeedback(null);
    setMicNote(null);
    setRecordedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [targetSentence]);

  const stopRecording = () => {
    if (autoStopTimerRef.current) {
      window.clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const startRecording = async () => {
    audioManager.stop();
    setMicNote(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicNote(
        'Trình duyệt này chưa hỗ trợ ghi âm trực tiếp. Con cứ bấm nghe giọng mẫu SGK rồi đọc to theo nhé!'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        audioManager.playSfx('correct');
        recordSpeakingPractice();
        onPracticeDone?.();
      };

      recorder.start();
      setRecording(true);

      // Gentle 12-second safety cap
      autoStopTimerRef.current = window.setTimeout(() => {
        stopRecording();
      }, 12000);
    } catch {
      setMicNote(
        'Chưa bật quyền Micro cho trình duyệt. Con có thể cho phép quyền Micro hoặc nghe giọng SGK rồi đọc to theo nhé!'
      );
      setRecording(false);
    }
  };

  const playRecording = () => {
    if (!recordedUrl) return;
    audioManager.stop();
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
    }
    const audio = new Audio(recordedUrl);
    playbackAudioRef.current = audio;
    setPlayingBack(true);
    audio.onended = () => setPlayingBack(false);
    audio.onerror = () => setPlayingBack(false);
    void audio.play().catch(() => setPlayingBack(false));
  };

  const startReadAloudChallenge = () => {
    audioManager.stop();
    setSpeechFeedback(null);
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    try {
      const rec = new Ctor();
      rec.lang = 'en-GB';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListeningSpeech(true);

      rec.onresult = (ev) => {
        const heard = ev.results[0]?.[0]?.transcript ?? '';
        const targetWords = normalizeEnglishAnswer(targetSentence, false)
          .split(/\s+/)
          .filter((wrd) => wrd.length > 1);
        const heardWords = new Set(
          normalizeEnglishAnswer(heard, false)
            .split(/\s+/)
            .filter(Boolean)
        );
        const matched = targetWords.filter((wrd) => heardWords.has(wrd)).length;
        const ratio = targetWords.length > 0 ? matched / targetWords.length : 0;
        const great = ratio >= 0.45;

        if (great) {
          audioManager.playSfx('correct');
          recordSpeakingPractice();
          onPracticeDone?.();
        } else {
          audioManager.playSfx('pop');
        }

        setSpeechFeedback({
          heard,
          great,
          praise: great
            ? 'Tuyệt vời! Giọng đọc tiếng Anh của con rất rõ ràng và tự tin! 🌟 (+5 Xu)'
            : 'Rất cố gắng! Con bấm nghe lại giọng mẫu SGK rồi thử đọc chậm rõ từng từ nhé! 💡',
        });
      };

      rec.onerror = () => {
        setListeningSpeech(false);
        setMicNote('Chưa nghe rõ giọng đọc — con có thể dùng nút Ghi âm & Nghe lại ổn định hơn nhé!');
      };

      rec.onend = () => setListeningSpeech(false);
      rec.start();
    } catch {
      setListeningSpeech(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {!recording ? (
          <button
            type="button"
            onClick={() => void startRecording()}
            className="min-h-[48px] px-4 py-2 rounded-2xl bg-[#FF5C6C] hover:bg-[#F43F5E] text-white border-b-4 border-[#BE123C] font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer active:translate-y-[2px]"
          >
            <Mic className="w-5 h-5" /> Ghi âm giọng con
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="min-h-[48px] px-4 py-2 rounded-2xl bg-[#1E293B] text-white border-b-4 border-black font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer animate-pulse"
          >
            <Square className="w-4 h-4 fill-white" /> Đang ghi... Bấm dừng
          </button>
        )}

        {recordedUrl && !recording && (
          <button
            type="button"
            onClick={playRecording}
            className={cn(
              'min-h-[48px] px-4 py-2 rounded-2xl bg-[#58CC02] text-white border-b-4 border-[#46A302] font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer active:translate-y-[2px]',
              playingBack && 'ring-4 ring-[#58CC02]/40'
            )}
          >
            {playingBack ? <Volume2 className="w-5 h-5 animate-pulse" /> : <Play className="w-5 h-5 fill-white" />}
            {playingBack ? 'Đang phát giọng con...' : 'Nghe lại giọng mình'}
          </button>
        )}

        {hasSpeechApi && !recording && (
          <button
            type="button"
            disabled={listeningSpeech}
            onClick={startReadAloudChallenge}
            className={cn(
              'min-h-[48px] px-4 py-2 rounded-2xl border-2 border-b-4 font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-1.5 cursor-pointer transition-all',
              listeningSpeech
                ? 'bg-[#F5F3FF] border-[#7C3AED] text-[#6D28D9] animate-pulse'
                : 'bg-white border-[#DDD6FE] text-[#6D28D9] hover:bg-[#F5F3FF]'
            )}
          >
            <Sparkles className="w-4 h-4" />
            {listeningSpeech ? 'Đang lắng nghe con đọc...' : 'Thử thách đọc to'}
          </button>
        )}
      </div>

      {speechFeedback && (
        <div
          className={cn(
            'rounded-xl px-3.5 py-2.5 border text-sm font-bold space-y-0.5',
            speechFeedback.great
              ? 'bg-[#ECFDDF] border-[#86EFAC] text-[#166534]'
              : 'bg-[#FEFCE8] border-[#FDE047] text-[#854D0E]'
          )}
        >
          <p>{speechFeedback.praise}</p>
          <p className="text-xs opacity-85">Máy nghe được: &ldquo;{speechFeedback.heard}&rdquo;</p>
        </div>
      )}

      {micNote && (
        <p className="text-xs sm:text-sm font-bold text-[#B45309] bg-[#FEFCE8] border border-[#FDE68A] rounded-xl px-3 py-2">
          💡 {micNote}
        </p>
      )}

      <p className="text-[11px] sm:text-xs font-semibold text-[#64748B] inline-flex items-center gap-1.5">
        <Shield className="w-3.5 h-3.5 text-[#58CC02] shrink-0" />
        An toàn tuyệt đối: Bản ghi âm chỉ lưu tạm trên máy của bé, không bao giờ gửi lên mạng!
      </p>
    </div>
  );
}
