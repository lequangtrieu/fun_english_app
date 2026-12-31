/**
 * Feature Flags tập trung cho FunEnglish (v3.0).
 * Cho phép giữ nguyên mã nguồn các module phụ đã viết nhưng ẩn/hiện sạch sẽ
 * theo từng giai đoạn phát triển mà không làm rối trải nghiệm Học sinh / Giáo viên.
 */
export const FEATURE_FLAGS = {
  student: {
    /** Bản thử cục bộ. Chỉ bật cho E5 Unit 11 khi chạy máy chủ xem trước. */
    unit11Pilot: process.env.FUNENGLISH_UNIT11_PILOT === '1',
    /** Từ điển bỏ túi 160 từ trên Bản đồ Unit */
    pocketDictionary: false,
    /** Trang Mini-Games tách riêng (/e5/games) */
    standaloneGamesHub: false,
    /** Góc Luyện Nói ghi âm tách riêng (/e5/speaking) */
    standaloneSpeakingHub: false,
    /** Cửa hàng Xu / Avatar / Khung / 15 Huy hiệu (/e5/rewards) */
    rewardsShop: false,
    /** Nút Sổ Lỗi Sai độc lập trên Bản đồ */
    mistakesHubCard: false,
    /** Tab 5 "Tổng hợp" trong từng Unit */
    unitSummaryTab: false,
    /** Chế độ "Nghe - Ghép chính tả" gõ phím trong tab Từ vựng */
    vocabDictationMode: false,
    /** Khối 2 Mini-Games nhúng dưới đáy tab Luyện tập trong Unit */
    unitMiniGamesInPractice: false,
    /** Nút phụ gọn duy nhất "Ôn tập & Thi thử Học kỳ" ở cuối Bản đồ */
    semesterAndExamsEntry: true,
    /** Chặng Trọng âm / Ngữ điệu (Lesson 3) gọn trong Unit E5 */
    phonicsStation: true,
    /** Chế độ Tập trung (?focus=1) khi HS mở từ QR Phiếu Word / Link Zalo */
    focusModeSupport: true,
  },
  teacher: {
    /** Trụ cột 1: Chiếu bảng Giảng bài Pro (Từ vựng · Mẫu câu · Hội thoại · Phonics) */
    classroomPresentation: true,
    /** Trụ cột 2: Game 12 Ô số Bí mật */
    mysteryBoxGame: true,
    /** Tiện ích gọi tên học sinh công bằng */
    randomNamePicker: true,
    /** Trụ cột 3: Tạo nhanh Link & Mã QR Giao bài Zalo (Focus Mode) */
    assignQrBuilder: true,
    /** Đã chốt: Tạm ẩn Vòng quay 4 Tổ ở giai đoạn tập trung cốt lõi */
    luckyWheelGame: false,
    /** Đã chốt: Gỡ trình in HTML A4 trên Web (dùng .agents/ Python .docx chuẩn TT27) */
    htmlPrintableBuilders: false,
  },
} as const;
