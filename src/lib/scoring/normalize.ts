const CONTRACTION_MAP: Array<[RegExp, string]> = [
  [/\bi'm\b/g, 'i am'],
  [/\bhe's\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bit's\b/g, 'it is'],
  [/\bwe're\b/g, 'we are'],
  [/\bthey're\b/g, 'they are'],
  [/\byou're\b/g, 'you are'],
  [/\bwhat's\b/g, 'what is'],
  [/\bwhere's\b/g, 'where is'],
  [/\bhow's\b/g, 'how is'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bweren't\b/g, 'were not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bwon't\b/g, 'will not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bi'd\b/g, 'i would'],
  [/\bi'll\b/g, 'i will'],
  [/\bwe'll\b/g, 'we will'],
];

/**
 * Normalizes student text answers gently for elementary learners:
 * - Unifies curly apostrophes/quotes (‘ ’ -> ')
 * - Collapses extra spaces
 * - Strips trailing sentence punctuation in practice mode
 * - Expands common English contractions so "I'm" === "I am"
 */
export function normalizeEnglishAnswer(input: string, expandContractions = true): string {
  let out = input
    .trim()
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/g, '')
    .trim()
    .toLowerCase();

  if (expandContractions) {
    for (const [pattern, replacement] of CONTRACTION_MAP) {
      out = out.replace(pattern, replacement);
    }
  }
  return out;
}

export function isAcceptedAnswer(userInput: string, acceptedAnswers: string[]): boolean {
  const normalizedUser = normalizeEnglishAnswer(userInput, true);
  if (!normalizedUser) return false;
  return acceptedAnswers.some(
    (ans) => normalizeEnglishAnswer(ans, true) === normalizedUser
  );
}

/**
 * Calculates TT27 encouraging level badge from a 10-point score.
 */
export function getTT27Encouragement(scoreOutOf10: number): {
  labelVi: string;
  messageVi: string;
  stars: 1 | 2 | 3;
} {
  if (scoreOutOf10 >= 9) {
    return {
      labelVi: 'Hoàn thành xuất sắc',
      messageVi: 'Tuyệt đỉnh luôn! Con đã làm chủ kiến thức rồi đó!',
      stars: 3,
    };
  }
  if (scoreOutOf10 >= 7) {
    return {
      labelVi: 'Hoàn thành tốt',
      messageVi: 'Giỏi lắm! Chỉ cần ôn thêm chút xíu là đạt điểm 10 tròn nhé!',
      stars: 2,
    };
  }
  if (scoreOutOf10 >= 5) {
    return {
      labelVi: 'Hoàn thành',
      messageVi: 'Con làm rất cố gắng! Cùng xem lại các câu sai để tiến bộ nhanh hơn nhé!',
      stars: 1,
    };
  }
  return {
    labelVi: 'Cố gắng thêm nhé',
    messageVi: 'Không sao cả, mỗi lần luyện tập là con giỏi thêm một chút! Ôn lại thẻ từ nhé!',
    stars: 1,
  };
}
