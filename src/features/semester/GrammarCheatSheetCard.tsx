'use client';

import React, { useState } from 'react';
import { BookMarked, Eye, EyeOff, Sparkles, CheckCircle2 } from 'lucide-react';
import { audioManager } from '@/lib/audio/AudioManager';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { cn } from '@/lib/cn';

interface IrregularVerb {
  v1: string;
  v2: string;
  vi: string;
  unit: string;
}

const GRADE5_IRREGULAR_VERBS: IrregularVerb[] = [
  { v1: 'go', v2: 'went', vi: 'đi', unit: 'U9, U10, U11' },
  { v1: 'swim', v2: 'swam', vi: 'bơi lội', unit: 'U11' },
  { v1: 'take', v2: 'took', vi: 'chụp (ảnh) / đi (thuyền)', unit: 'U11' },
  { v1: 'eat', v2: 'ate', vi: 'ăn', unit: 'U11, U14' },
  { v1: 'see', v2: 'saw', vi: 'thấy / tham quan', unit: 'U11' },
  { v1: 'buy', v2: 'bought', vi: 'mua', unit: 'U11, U12' },
  { v1: 'have', v2: 'had', vi: 'có / ăn (bữa)', unit: 'U9, U15' },
  { v1: 'do', v2: 'did', vi: 'làm', unit: 'U9, U11' },
  { v1: 'be (am/is)', v2: 'was', vi: 'thì / ở (số ít)', unit: 'U9, U10, U17' },
  { v1: 'be (are)', v2: 'were', vi: 'thì / ở (số nhiều)', unit: 'U9, U10' },
  { v1: 'sing', v2: 'sang', vi: 'hát', unit: 'U9, U17' },
  { v1: 'make', v2: 'made', vi: 'làm / chế biến', unit: 'U12' },
  { v1: 'drink', v2: 'drank', vi: 'uống', unit: 'U14' },
  { v1: 'come', v2: 'came', vi: 'đến', unit: 'U9' },
  { v1: 'run', v2: 'ran', vi: 'chạy', unit: 'U17' },
  { v1: 'win', v2: 'won', vi: 'chiến thắng', unit: 'U17' },
  { v1: 'write', v2: 'wrote', vi: 'viết', unit: 'U7' },
  { v1: 'read', v2: 'read', vi: 'đọc (phát âm /red/)', unit: 'U7, U17' },
  { v1: 'draw', v2: 'drew', vi: 'vẽ', unit: 'U4' },
  { v1: 'ride', v2: 'rode', vi: 'đạp (xe)', unit: 'U4, U18' },
  { v1: 'wear', v2: 'wore', vi: 'mặc / đội', unit: 'U16' },
  { v1: 'tell', v2: 'told', vi: 'kể (chuyện)', unit: 'U17' },
  { v1: 'give', v2: 'gave', vi: 'tặng / đưa cho', unit: 'U12' },
  { v1: 'get', v2: 'got', vi: 'đến nơi / nhận được', unit: 'U18' },
];

export function GrammarCheatSheetCard() {
  const [quizMode, setQuizMode] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const toggleReveal = (v1: string) => {
    audioManager.playSfx('pop');
    setRevealed((prev) => ({ ...prev, [v1]: !prev[v1] }));
  };

  return (
    <div className="space-y-5">
      {/* Part 1: 3 Core Grade 5 Tenses */}
      <SurfaceCard className="space-y-4 border-[#1CB0F6]/40 bg-gradient-to-br from-[#F0F9FF] via-white to-[#FEFCE8]">
        <div className="flex items-center gap-2">
          <BookMarked className="w-5 h-5 text-[#0284C7]" />
          <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
            3 Thì Ngữ pháp &ldquo;Ôn tủ&rdquo; Thi Cuối kỳ Lớp 5
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white border-2 border-[#BFDBFE] p-3.5 space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-display font-extrabold text-xs">
              1. Hiện tại đơn (Thói quen)
            </span>
            <p className="text-xs font-extrabold text-[#334155]">
              I/You/We/They + V • He/She/It + V-s/es
            </p>
            <p className="text-xs font-semibold text-[#64748B]">
              Dấu hiệu: <em>always, usually, often, sometimes, every day, once/twice a week</em>.
            </p>
            <p className="text-xs font-bold text-[#0F172A] bg-[#F8FAFC] rounded-lg px-2 py-1">
              VD: She <strong>eats</strong> healthy food every day.
            </p>
          </div>

          <div className="rounded-2xl bg-white border-2 border-[#FDE047] p-3.5 space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FEFCE8] text-[#A16207] font-display font-extrabold text-xs">
              2. Quá khứ đơn (Đã xảy ra)
            </span>
            <p className="text-xs font-extrabold text-[#334155]">
              Did + S + V nguyên thể? → S + V-ed / V2
            </p>
            <p className="text-xs font-semibold text-[#64748B]">
              Dấu hiệu: <em>yesterday, last weekend, last Sunday, last summer</em>.
            </p>
            <p className="text-xs font-bold text-[#0F172A] bg-[#F8FAFC] rounded-lg px-2 py-1">
              VD: Did you <strong>swim</strong>? – Yes, I <strong>swam</strong>!
            </p>
          </div>

          <div className="rounded-2xl bg-white border-2 border-[#BBF7D0] p-3.5 space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#ECFDDF] text-[#15803D] font-display font-extrabold text-xs">
              3. Tương lai (Dự định / Sẽ làm)
            </span>
            <p className="text-xs font-extrabold text-[#334155]">
              will / won&apos;t + V • be going to + V
            </p>
            <p className="text-xs font-semibold text-[#64748B]">
              Dấu hiệu: <em>at Tet, on Children&apos;s Day, this summer, tomorrow</em>.
            </p>
            <p className="text-xs font-bold text-[#0F172A] bg-[#F8FAFC] rounded-lg px-2 py-1">
              VD: I<strong>&apos;ll make</strong> spring rolls. / I&apos;m <strong>going to visit</strong> Hue.
            </p>
          </div>
        </div>
      </SurfaceCard>

      {/* Part 2: 24 High-Frequency Irregular Verbs V1 -> V2 with Flashcard Quiz Toggle */}
      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] flex items-center gap-1.5">
              <Sparkles className="w-5 h-5 text-[#FF8A3D]" />
              24 Động từ Bất quy tắc (V1 → V2) Hay thi nhất
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
              Bật chế độ <strong>Che cột V2</strong> để bé tự nhẩm quá khứ rồi chạm từng thẻ kiểm tra siêu nhanh trong 30 giây!
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              setQuizMode((v) => !v);
              setRevealed({});
            }}
            className={cn(
              'min-h-[42px] px-4 rounded-2xl border-2 border-b-4 font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all',
              quizMode
                ? 'bg-[#FF8A3D] text-white border-[#E06B1F]'
                : 'bg-[#FEFCE8] text-[#854D0E] border-[#FDE047]'
            )}
          >
            {quizMode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {quizMode ? 'Hiện lại toàn bộ V2' : '⚡ Che cột V2 để tự kiểm tra'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {GRADE5_IRREGULAR_VERBS.map((item) => {
            const isHidden = quizMode && !revealed[item.v1];
            return (
              <button
                key={item.v1}
                type="button"
                onClick={() => (quizMode ? toggleReveal(item.v1) : undefined)}
                className={cn(
                  'rounded-2xl border-2 p-3 text-left transition-all',
                  quizMode ? 'cursor-pointer hover:border-[#FF8A3D] active:scale-[0.98]' : 'cursor-default',
                  quizMode && revealed[item.v1]
                    ? 'bg-[#ECFDDF] border-[#58CC02]'
                    : 'bg-white border-[#E6ECF5]'
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display font-extrabold text-base text-[#1E293B]">
                    {item.v1}
                  </span>
                  <span className="text-xs font-extrabold text-[#94A3B8]">→</span>
                  {isHidden ? (
                    <span className="px-2 py-0.5 rounded-lg bg-[#FFF7ED] border border-dashed border-[#FB923C] text-xs font-extrabold text-[#C2410C]">
                      Chạm lật?
                    </span>
                  ) : (
                    <span className="font-display font-extrabold text-base text-[#0284C7] inline-flex items-center gap-1">
                      {item.v2}
                      {quizMode && revealed[item.v1] && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#58CC02]" />
                      )}
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-[#64748B] mt-1 truncate">{item.vi}</p>
                <p className="text-[10px] font-extrabold text-[#94A3B8] mt-0.5">{item.unit}</p>
              </button>
            );
          })}
        </div>
      </SurfaceCard>
    </div>
  );
}
