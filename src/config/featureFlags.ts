/**
 * Feature Flags tập trung cho FunEnglish.
 * Tách rõ phần Học sinh và phần Giáo viên.
 */
export const FEATURE_FLAGS = {
  student: {
    /** Nút phụ gọn duy nhất "Ôn tập & Thi thử Học kỳ" ở cuối Bản đồ */
    semesterAndExamsEntry: true,
    /** Chế độ Tập trung (?focus=1) khi HS mở từ QR Phiếu Word / Link Zalo */
    focusModeSupport: true,
  },
  teacher: {
    /** Trụ cột 1: Chiếu bảng Giảng bài Pro (Từ vựng · Lý thuyết & Ghi vở · Mẫu câu · Hội thoại · Chữa bài tập) */
    classroomPresentation: true,
    /** Trụ cột 2: Game 12 Ô số Bí mật */
    mysteryBoxGame: true,
    /** Tiện ích gọi tên học sinh công bằng */
    randomNamePicker: true,
    /** Trụ cột 3: Tạo nhanh Link & Mã QR Giao bài Zalo (Focus Mode) */
    assignQrBuilder: true,
  },
} as const;
