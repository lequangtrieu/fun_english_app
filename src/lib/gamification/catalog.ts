import type { StudentProgress } from '@/types/schema';

export interface AvatarItem {
  id: string;
  emoji: string;
  nameVi: string;
  cost: number;
  bgClass: string;
}

export interface FrameItem {
  id: string;
  nameVi: string;
  cost: number;
  ringClass: string;
  cardAccentHex: string;
  badgeEmoji: string;
}

export interface BadgeDef {
  id: string;
  icon: string;
  titleVi: string;
  descVi: string;
  check: (p: StudentProgress) => boolean;
}

export const AVATAR_CATALOG: AvatarItem[] = [
  { id: 'owl', emoji: '🦉', nameVi: 'Cú Funi', cost: 0, bgClass: 'bg-[#EFF6FF]' },
  { id: 'dolphin', emoji: '🐬', nameVi: 'Cá Heo Xanh', cost: 20, bgClass: 'bg-[#E0F2FE]' },
  { id: 'fox', emoji: '🦊', nameVi: 'Cáo Thông Minh', cost: 25, bgClass: 'bg-[#FFF7ED]' },
  { id: 'panda', emoji: '🐼', nameVi: 'Gấu Trúc', cost: 30, bgClass: 'bg-[#F1F5F9]' },
  { id: 'cat', emoji: '🐱', nameVi: 'Mèo Chăm Chỉ', cost: 35, bgClass: 'bg-[#FEFCE8]' },
  { id: 'dog', emoji: '🐶', nameVi: 'Cún Vui Vẻ', cost: 35, bgClass: 'bg-[#FFFBEB]' },
  { id: 'rabbit', emoji: '🐰', nameVi: 'Thỏ Nhanh Nhẹn', cost: 40, bgClass: 'bg-[#FDF2F8]' },
  { id: 'lion', emoji: '🦁', nameVi: 'Sư Tử Dũng Cảm', cost: 50, bgClass: 'bg-[#FEF3C7]' },
  { id: 'unicorn', emoji: '🦄', nameVi: 'Kỳ Lân Phép Thuật', cost: 65, bgClass: 'bg-[#F5F3FF]' },
  { id: 'dragon', emoji: '🐲', nameVi: 'Rồng Nhỏ Tài Ba', cost: 80, bgClass: 'bg-[#ECFDF5]' },
  { id: 'astronaut', emoji: '🧑‍🚀', nameVi: 'Phi Hành Gia', cost: 95, bgClass: 'bg-[#EEF2FF]' },
  { id: 'hero', emoji: '🦸', nameVi: 'Siêu Sao Tiếng Anh', cost: 120, bgClass: 'bg-[#FFF1F2]' },
];

export const FRAME_CATALOG: FrameItem[] = [
  {
    id: 'classic',
    nameVi: 'Xanh Bầu Trời',
    cost: 0,
    ringClass: 'ring-4 ring-[#1CB0F6] border-white',
    cardAccentHex: '#1CB0F6',
    badgeEmoji: '📘',
  },
  {
    id: 'meadow',
    nameVi: 'Lá Xanh Tươi',
    cost: 25,
    ringClass: 'ring-4 ring-[#58CC02] border-white',
    cardAccentHex: '#58CC02',
    badgeEmoji: '🌿',
  },
  {
    id: 'sunrise',
    nameVi: 'Nắng Cam Rực Rỡ',
    cost: 40,
    ringClass: 'ring-4 ring-[#FF8A3D] border-white',
    cardAccentHex: '#FF8A3D',
    badgeEmoji: '🌅',
  },
  {
    id: 'starlight',
    nameVi: 'Ánh Sao Vàng',
    cost: 55,
    ringClass: 'ring-4 ring-[#FFC800] border-white',
    cardAccentHex: '#EAB308',
    badgeEmoji: '⭐',
  },
  {
    id: 'royal',
    nameVi: 'Tím Hoàng Gia',
    cost: 75,
    ringClass: 'ring-4 ring-[#8B5CF6] border-white',
    cardAccentHex: '#7C3AED',
    badgeEmoji: '👑',
  },
  {
    id: 'rainbow',
    nameVi: 'Cầu Vồng Thủ Khoa',
    cost: 100,
    ringClass: 'ring-4 ring-[#EC4899] border-[#FDE047]',
    cardAccentHex: '#EC4899',
    badgeEmoji: '🌈',
  },
];

export const BADGE_CATALOG: BadgeDef[] = [
  {
    id: 'first-star',
    icon: '⭐',
    titleVi: 'Ngôi Sao Đầu Tiên',
    descVi: 'Đạt ngôi sao vàng đầu tiên trên FunEnglish.',
    check: (p) => p.gamification.totalStars >= 1,
  },
  {
    id: 'first-unit-3stars',
    icon: '🌟',
    titleVi: 'Chinh Phục 3 Sao',
    descVi: 'Đạt trọn 3 sao vàng ở ít nhất 1 Unit.',
    check: (p) => Object.values(p.unitProgress).some((u) => u.starsEarned === 3),
  },
  {
    id: 'vocab-20',
    icon: '📖',
    titleVi: 'Mọt Sách Nhí',
    descVi: 'Thuộc ít nhất 20 từ vựng Global Success.',
    check: (p) =>
      Object.values(p.vocabMastery).filter((v) => v.status === 'mastered').length >= 20,
  },
  {
    id: 'vocab-60',
    icon: '📚',
    titleVi: 'Từ Điển Sống',
    descVi: 'Thuộc ít nhất 60 từ vựng Global Success.',
    check: (p) =>
      Object.values(p.vocabMastery).filter((v) => v.status === 'mastered').length >= 60,
  },
  {
    id: 'vocab-120',
    icon: '🏅',
    titleVi: 'Vua Từ Vựng Tiểu học',
    descVi: 'Thuộc từ 120 từ vựng Global Success trở lên.',
    check: (p) =>
      Object.values(p.vocabMastery).filter((v) => v.status === 'mastered').length >= 120,
  },
  {
    id: 'streak-3',
    icon: '🔥',
    titleVi: '3 Ngày Chăm Chỉ',
    descVi: 'Duy trì chuỗi học liên tiếp 3 ngày (có Khiên cuối tuần).',
    check: (p) => p.gamification.streakDays >= 3,
  },
  {
    id: 'streak-7',
    icon: '⚡',
    titleVi: 'Chiến Binh 1 Tuần',
    descVi: 'Duy trì chuỗi học liên tiếp 7 ngày!',
    check: (p) => p.gamification.streakDays >= 7,
  },
  {
    id: 'hk1-explorer',
    icon: '📘',
    titleVi: 'Nhà Thám Hiểm HK1',
    descVi: 'Đạt ít nhất 15 sao trong các Unit Học kỳ 1.',
    check: (p) => {
      let stars = 0;
      for (const [key, val] of Object.entries(p.unitProgress)) {
        const m = key.match(/(?:^(e[1-5]):)?unit-(\d+)$/);
        if (!m) continue;
        const g = m[1] ?? 'e5';
        const num = Number(m[2]);
        const hk1Max = g === 'e1' || g === 'e2' ? 8 : 10;
        if (num >= 1 && num <= hk1Max) stars += val.starsEarned;
      }
      return stars >= 15;
    },
  },
  {
    id: 'hk2-explorer',
    icon: '📙',
    titleVi: 'Nhà Thám Hiểm HK2',
    descVi: 'Đạt ít nhất 15 sao trong các Unit Học kỳ 2.',
    check: (p) => {
      let stars = 0;
      for (const [key, val] of Object.entries(p.unitProgress)) {
        const m = key.match(/(?:^(e[1-5]):)?unit-(\d+)$/);
        if (!m) continue;
        const g = m[1] ?? 'e5';
        const num = Number(m[2]);
        const hk1Max = g === 'e1' || g === 'e2' ? 8 : 10;
        if (num > hk1Max) stars += val.starsEarned;
      }
      return stars >= 15;
    },
  },
  {
    id: 'exam-finisher',
    icon: '📝',
    titleVi: 'Thí Sinh Tự Tin',
    descVi: 'Hoàn thành bài Thi thử Học kỳ đầu tiên.',
    check: (p) => p.examHistory.length >= 1,
  },
  {
    id: 'exam-ace',
    icon: '🏆',
    titleVi: 'Thủ Khoa Điểm 9+',
    descVi: 'Đạt từ 9.0/10 điểm trở lên trong một đề Thi thử TT27.',
    check: (p) => p.examHistory.some((e) => e.score >= 9),
  },
  {
    id: 'mistake-fixer',
    icon: '🧹',
    titleVi: 'Thợ Săn Lỗi Sai',
    descVi: 'Sửa đúng lại ít nhất 5 câu từng làm nhầm.',
    check: (p) => p.mistakesBank.filter((m) => m.resolved).length >= 5,
  },
];

export function evaluateUnlockedBadges(progress: StudentProgress): string[] {
  const set = new Set(progress.gamification.unlockedBadges);
  for (const badge of BADGE_CATALOG) {
    if (badge.check(progress)) {
      set.add(badge.id);
    }
  }
  return Array.from(set);
}

export function getAvatarById(id: string): AvatarItem {
  return AVATAR_CATALOG.find((a) => a.id === id) ?? AVATAR_CATALOG[0];
}

export function getFrameById(id: string): FrameItem {
  return FRAME_CATALOG.find((f) => f.id === id) ?? FRAME_CATALOG[0];
}
