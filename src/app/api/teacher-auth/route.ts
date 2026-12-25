import { NextResponse } from 'next/server';
import {
  createTeacherSessionToken,
  isTeacherAuthConfigured,
  TEACHER_SESSION_COOKIE,
  TEACHER_SESSION_MAX_AGE_SECONDS,
  verifyTeacherPasscode,
} from '@/lib/auth/teacherAuth';

export async function POST(request: Request) {
  if (!isTeacherAuthConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Chưa cấu hình biến môi trường TEACHER_ACCESS_CODE trên server. Vui lòng thiết lập trong .env.local (local) hoặc Vercel Environment Variables.',
      },
      { status: 503 }
    );
  }

  let passcode = '';
  try {
    const body = (await request.json()) as { passcode?: unknown };
    if (typeof body?.passcode === 'string') {
      passcode = body.passcode;
    }
  } catch {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }

  const valid = await verifyTeacherPasscode(passcode);
  if (!valid) {
    return NextResponse.json(
      { ok: false, error: 'Mã truy cập Giáo viên không đúng. Vui lòng kiểm tra lại.' },
      { status: 401 }
    );
  }

  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');

  const token = await createTeacherSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(TEACHER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: TEACHER_SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

export async function DELETE(request: Request) {
  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');
  const response = NextResponse.json({ ok: true });
  response.cookies.set(TEACHER_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 0,
  });
  return response;
}
