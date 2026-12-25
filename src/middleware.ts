import { NextResponse, type NextRequest } from 'next/server';
import {
  TEACHER_SESSION_COOKIE,
  verifyTeacherSessionToken,
} from '@/lib/auth/teacherAuth';

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!pathname.startsWith('/teacher')) {
    return NextResponse.next();
  }

  const token = request.cookies.get(TEACHER_SESSION_COOKIE)?.value;
  const isAuthenticated = await verifyTeacherSessionToken(token);

  // Đã đăng nhập rồi mà vào /teacher/login -> chuyển thẳng sang bảng điều khiển
  if (pathname === '/teacher/login') {
    if (isAuthenticated) {
      const target = request.nextUrl.searchParams.get('next');
      const safeTarget =
        target && target.startsWith('/teacher') && !target.startsWith('//') && !target.startsWith('/teacher/login')
          ? target
          : '/teacher';
      return NextResponse.redirect(new URL(safeTarget, request.url));
    }
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  // Chưa đăng nhập -> chặn ngay từ tầng server/edge, redirect về /teacher/login
  if (!isAuthenticated) {
    const loginUrl = new URL('/teacher/login', request.url);
    const requestedPath = `${pathname}${search}`;
    if (requestedPath && requestedPath !== '/teacher') {
      loginUrl.searchParams.set('next', requestedPath);
    }
    const res = NextResponse.redirect(loginUrl);
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  const response = NextResponse.next();
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export const config = {
  matcher: ['/teacher', '/teacher/:path*'],
};
