/**
 * Edge-compatible Teacher Session Authentication (HMAC-SHA256 via Web Crypto API).
 * - Mật khẩu giáo viên nằm hoàn toàn trên server env (`TEACHER_ACCESS_CODE`).
 * - Cookie `fe_teacher_session` là HttpOnly, SameSite=Lax, không thể đọc từ JS phía client.
 * - Tương thích đồng thời Next.js Edge Middleware và Node Route Handlers.
 */

export const TEACHER_SESSION_COOKIE = 'fe_teacher_session';
export const TEACHER_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 ngày

function getAccessCode(): string {
  return (process.env.TEACHER_ACCESS_CODE ?? '').trim();
}

function getSigningSecret(): string {
  const explicit = (process.env.TEACHER_SESSION_SECRET ?? '').trim();
  if (explicit.length >= 16) return explicit;
  const code = getAccessCode();
  if (!code) return '';
  return `funenglish-teacher-session-v3::${code}`;
}

export function isTeacherAuthConfigured(): boolean {
  return getAccessCode().length >= 4;
}

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toHex(sig);
}

/**
 * Kiểm tra mã truy cập giáo viên bằng constant-time hash comparison.
 */
export async function verifyTeacherPasscode(inputCode: string): Promise<boolean> {
  const expected = getAccessCode();
  const candidate = inputCode.trim();
  if (!expected || !candidate) return false;

  const secret = getSigningSecret();
  const [hExpected, hCandidate] = await Promise.all([
    hmacSha256Hex(secret, `passcode:${expected}`),
    hmacSha256Hex(secret, `passcode:${candidate}`),
  ]);
  return constantTimeEqual(hExpected, hCandidate);
}

/**
 * Ký token phiên đăng nhập giáo viên dạng `v3.<expUnixSec>.<hmacHex>`.
 */
export async function createTeacherSessionToken(): Promise<string> {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error('TEACHER_ACCESS_CODE is not configured on server.');
  }
  const exp = Math.floor(Date.now() / 1000) + TEACHER_SESSION_MAX_AGE_SECONDS;
  const payload = `v3.${exp}`;
  const sig = await hmacSha256Hex(secret, payload);
  return `${payload}.${sig}`;
}

/**
 * Xác thực cookie phiên đăng nhập giáo viên trong Edge Middleware / Server.
 */
export async function verifyTeacherSessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = getSigningSecret();
  if (!secret) return false;

  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [version, expStr, sig] = parts;
  if (version !== 'v3' || !expStr || !sig) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expectedSig = await hmacSha256Hex(secret, `${version}.${expStr}`);
  return constantTimeEqual(sig, expectedSig);
}

/**
 * Chống Open Redirect: chỉ cho phép đường dẫn nội bộ nằm trong `/teacher`.
 */
export function sanitizeTeacherRedirectPath(rawNext: string | null | undefined): string {
  if (!rawNext) return '/teacher';
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/teacher') || trimmed.startsWith('//')) {
    return '/teacher';
  }
  if (trimmed === '/teacher/login' || trimmed.startsWith('/teacher/login?')) {
    return '/teacher';
  }
  return trimmed;
}
