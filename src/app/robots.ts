import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/teacher', '/teacher/*', '/api/*'],
    },
    sitemap: 'https://fun-english-app.vercel.app/sitemap.xml',
  };
}
