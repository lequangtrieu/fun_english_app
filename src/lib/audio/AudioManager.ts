'use client';

import { getMediaUrl } from '@/lib/media/mediaUrl';

export type SfxKind = 'pop' | 'correct' | 'wrong' | 'celebrate';

export interface PlayAudioOptions {
  rate?: 0.8 | 1.0;
  fallbackText?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

const MAX_AUDIO_CACHE = 48;

/**
 * Singleton Audio Manager for FunEnglish:
 * - Guarantees only 1 SGK audio clip plays at a time.
 * - Caches preloaded/played HTMLAudioElement instances (bounded LRU) for 0ms repeat taps on 4G.
 * - Supports 1.0x (normal) and 0.8x (slow-learners) playback rate.
 * - Falls back gracefully to Web Speech API (en-GB) if a clip is missing.
 * - Synthesizes crisp, kid-friendly UI SFX via Web Audio API (0 KB download, 0ms latency).
 */
class FunEnglishAudioManager {
  private currentAudio: HTMLAudioElement | null = null;
  private currentOnEnd: (() => void) | null = null;
  private audioCtx: AudioContext | null = null;
  private sfxEnabled = true;
  private audioCache = new Map<string, HTMLAudioElement>();

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  private getOrCreateAudio(resolvedUrl: string): HTMLAudioElement {
    const existing = this.audioCache.get(resolvedUrl);
    if (existing) {
      // Refresh LRU position
      this.audioCache.delete(resolvedUrl);
      this.audioCache.set(resolvedUrl, existing);
      return existing;
    }

    const audio = new Audio(resolvedUrl);
    audio.preload = 'auto';

    if (this.audioCache.size >= MAX_AUDIO_CACHE) {
      const oldestKey = this.audioCache.keys().next().value;
      if (oldestKey && this.audioCache.get(oldestKey) !== this.currentAudio) {
        this.audioCache.delete(oldestKey);
      }
    }
    this.audioCache.set(resolvedUrl, audio);
    return audio;
  }

  public preload(url?: string) {
    if (typeof window === 'undefined' || !url) return;
    const resolved = getMediaUrl(url);
    if (!resolved || this.audioCache.has(resolved)) return;
    try {
      const audio = this.getOrCreateAudio(resolved);
      audio.load();
    } catch {
      // Ignore preload errors silently
    }
  }

  public stop() {
    const prevOnEnd = this.currentOnEnd;
    this.currentOnEnd = null;
    if (this.currentAudio) {
      this.currentAudio.pause();
      try {
        this.currentAudio.currentTime = 0;
      } catch {
        // Ignore seek error before metadata loads
      }
      this.currentAudio.onplay = null;
      this.currentAudio.onended = null;
      this.currentAudio.onerror = null;
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    // Notify the previous caller so any playing button UI resets cleanly (no stuck pulse)
    if (prevOnEnd) {
      try {
        prevOnEnd();
      } catch {
        // Ignore callback errors on stop
      }
    }
  }

  public async playClip(url: string, options: PlayAudioOptions = {}): Promise<void> {
    if (typeof window === 'undefined') return;
    this.stop();

    const rate = options.rate ?? 1.0;
    const resolved = getMediaUrl(url);

    if (!resolved) {
      if (options.fallbackText) {
        this.speakFallback(options.fallbackText, rate, options);
      }
      return;
    }

    const audio = this.getOrCreateAudio(resolved);
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore seek before ready
    }
    audio.playbackRate = rate;
    this.currentAudio = audio;
    this.currentOnEnd = options.onEnd ?? null;

    audio.onplay = () => options.onStart?.();
    audio.onended = () => {
      if (this.currentAudio === audio) {
        this.currentAudio = null;
        this.currentOnEnd = null;
      }
      options.onEnd?.();
    };
    audio.onerror = () => {
      if (this.currentAudio === audio) {
        this.currentAudio = null;
        this.currentOnEnd = null;
      }
      this.audioCache.delete(resolved);
      if (options.fallbackText) {
        this.speakFallback(options.fallbackText, rate, options);
      } else {
        options.onError?.();
      }
    };

    try {
      await audio.play();
    } catch {
      if (this.currentAudio === audio) {
        this.currentAudio = null;
        this.currentOnEnd = null;
      }
      if (options.fallbackText) {
        this.speakFallback(options.fallbackText, rate, options);
      } else {
        options.onError?.();
      }
    }
  }

  private speakFallback(text: string, rate: number, options: PlayAudioOptions) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options.onError?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB'; // Global Success uses British English
    utterance.rate = rate;
    this.currentOnEnd = options.onEnd ?? null;
    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => {
      this.currentOnEnd = null;
      options.onEnd?.();
    };
    utterance.onerror = () => {
      this.currentOnEnd = null;
      options.onError?.();
    };
    window.speechSynthesis.speak(utterance);
  }

  public playSfx(kind: SfxKind) {
    if (!this.sfxEnabled || typeof window === 'undefined') return;
    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!this.audioCtx) {
        this.audioCtx = new AudioContextCtor();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }

      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      const playTone = (freq: number, start: number, dur: number, type: OscillatorType, vol = 0.08) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };

      if (kind === 'pop') {
        playTone(540, now, 0.07, 'sine', 0.06);
      } else if (kind === 'correct') {
        playTone(587.33, now, 0.12, 'triangle', 0.09); // D5
        playTone(880.0, now + 0.09, 0.22, 'triangle', 0.1); // A5
      } else if (kind === 'wrong') {
        playTone(300, now, 0.14, 'sine', 0.07);
        playTone(240, now + 0.12, 0.2, 'sine', 0.06);
      } else if (kind === 'celebrate') {
        playTone(523.25, now, 0.12, 'triangle', 0.09); // C5
        playTone(659.25, now + 0.1, 0.12, 'triangle', 0.09); // E5
        playTone(783.99, now + 0.2, 0.14, 'triangle', 0.1); // G5
        playTone(1046.5, now + 0.32, 0.35, 'triangle', 0.11); // C6
      }
    } catch {
      // Ignore SFX failure silently on restricted browsers
    }
  }
}

export const audioManager = new FunEnglishAudioManager();
