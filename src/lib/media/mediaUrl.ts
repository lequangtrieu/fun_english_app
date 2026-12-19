/**
 * Resolves static media URLs (WebP images, SGK MP3 audio clips).
 * Phase 1–3: Serves directly from local `public/media/...` (0đ on Vercel Hobby).
 * Phase 5: Switch seamlessly to Cloudflare R2 CDN by setting NEXT_PUBLIC_MEDIA_BASE_URL.
 */
export function getMediaUrl(relativePath: string): string {
  if (!relativePath) return '';
  if (/^https?:\/\//i.test(relativePath)) {
    return relativePath;
  }
  const normalized = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  const baseUrl = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, '');
  if (!baseUrl) {
    return normalized;
  }
  return `${baseUrl}${normalized}`;
}
