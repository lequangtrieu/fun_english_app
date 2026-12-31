/**
 * Feature Flags tập trung cho FunEnglish.
 * Tách rõ phần Học sinh đang hoạt động và phần Giáo viên đóng băng.
 */
export const GUIDED_E5_UNITS = [
  'unit-01',
  'unit-02',
  'unit-03',
  'unit-04',
  'unit-05',
  'unit-06',
  'unit-07',
  'unit-08',
  'unit-09',
  'unit-10',
  'unit-11',
  'unit-12',
  'unit-13',
  'unit-14',
  'unit-15',
  'unit-16',
  'unit-17',
  'unit-18',
  'unit-19',
  'unit-20',
] as const;

export const FEATURE_FLAGS = {
  student: {
    /** Bật giao diện Mẫu câu dẫn hướng (3 tab + Luyện nói) cho danh sách Unit E5 đã duyệt. Tắt mặc định. */
    guidedE5:
      process.env.FUNENGLISH_GUIDED_E5 === '1' ||
      process.env.FUNENGLISH_UNIT11_PILOT === '1',
    /** Nút phụ gọn duy nhất "Ôn tập & Thi thử Học kỳ" ở cuối Bản đồ */
    semesterAndExamsEntry: true,
    /** Chặng Trọng âm / Ngữ điệu (Lesson 3) cho các Unit chưa chuyển sang giao diện 3 tab */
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
  },
} as const;
