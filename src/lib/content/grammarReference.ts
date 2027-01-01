export interface CoreTense {
  id: 'present' | 'past' | 'future';
  badgeVi: string;
  formulaEn: string;
  signalsEn: string;
  exampleHtml: {
    prefix: string;
    bold1: string;
    mid?: string;
    bold2?: string;
    suffix: string;
  };
  tipVi: string;
}

export interface IrregularVerb {
  v1: string;
  v2: string;
  vi: string;
  unit: string;
}

export const GRADE5_CORE_TENSES: CoreTense[] = [
  {
    id: 'present',
    badgeVi: '1. Hiện tại đơn (Thói quen)',
    formulaEn: 'I/You/We/They + V • He/She/It + V-s/es',
    signalsEn: 'always, usually, often, sometimes, every day, once/twice a week',
    exampleHtml: {
      prefix: 'She ',
      bold1: 'eats',
      suffix: ' healthy food every day.',
    },
    tipVi: 'Chủ ngữ số ít (He/She/It) thêm -s/-es; câu hỏi dùng Do / Does + V nguyên mẫu.',
  },
  {
    id: 'past',
    badgeVi: '2. Quá khứ đơn (Đã xảy ra)',
    formulaEn: 'Did + S + V nguyên thể? → S + V-ed / V2',
    signalsEn: 'yesterday, last weekend, last Sunday, last summer',
    exampleHtml: {
      prefix: 'Did you ',
      bold1: 'swim',
      mid: '? – Yes, I ',
      bold2: 'swam',
      suffix: '!',
    },
    tipVi: 'Sau Did / didn’t giữ động từ nguyên mẫu; câu khẳng định đổi sang V-ed hoặc V2.',
  },
  {
    id: 'future',
    badgeVi: '3. Tương lai (Dự định / Sẽ làm)',
    formulaEn: "will / won't + V • be going to + V",
    signalsEn: "at Tet, on Children's Day, this summer, tomorrow",
    exampleHtml: {
      prefix: 'I',
      bold1: "'ll make",
      mid: " spring rolls. / I'm ",
      bold2: 'going to visit',
      suffix: ' Hue.',
    },
    tipVi: 'Sau will / won’t và be going to luôn dùng động từ nguyên mẫu không chia.',
  },
];

export const GRADE5_IRREGULAR_VERBS: IrregularVerb[] = [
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
