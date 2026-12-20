import type { MetadataRoute } from 'next';
import { getAllExams, getAllReadyUnits } from '@/lib/content/loader';

const BASE_URL = 'https://fun-english-app.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const units = getAllReadyUnits('e5');
  const exams = getAllExams('e5');

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${BASE_URL}/e5`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/e5/semester/hk1`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${BASE_URL}/e5/semester/hk2`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${BASE_URL}/e5/exams`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/e5/games`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${BASE_URL}/e5/speaking`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${BASE_URL}/e5/rewards`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/e5/mistakes`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/e5/teach`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
  ];

  const unitRoutes: MetadataRoute.Sitemap = units.map((u) => ({
    url: `${BASE_URL}/e5/unit/${u.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const examRoutes: MetadataRoute.Sitemap = exams.map((ex) => ({
    url: `${BASE_URL}/e5/exams/${ex.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...unitRoutes, ...examRoutes];
}
