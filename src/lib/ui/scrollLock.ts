'use client';

let activeLocks = 0;
let prevHtmlOverflow = '';
let prevBodyOverflow = '';

/**
 * Khóa thanh cuộn trang nền an toàn cho cả <html> và <body>.
 * Hỗ trợ modal lồng modal (ref-count) để không tạo 2 thanh cuộn dọc song song
 * trên Windows Chrome/Edge và không bị mở khóa sớm khi đóng modal con.
 */
export function lockPageScroll(): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  if (activeLocks === 0) {
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  activeLocks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks === 0) {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    }
  };
}
