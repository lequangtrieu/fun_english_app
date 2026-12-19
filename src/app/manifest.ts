import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FunEnglish — Tiếng Anh Tiểu học Global Success',
    short_name: 'FunEnglish',
    description:
      'Webapp tự học từ vựng, mẫu câu và luyện tập Tiếng Anh Tiểu học bám sát SGK Global Success.',
    start_url: '/e5',
    display: 'standalone',
    background_color: '#FFFDF7',
    theme_color: '#1CB0F6',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
