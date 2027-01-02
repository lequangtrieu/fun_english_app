import type { MetadataRoute } from 'next';
import { getActiveGradeIds, getAllExams, getAllReadyUnits } from '@/lib/content/loader';
import { getGradeProfile } from '@/config/gradeProfiles';

const BASE_URL = 'https://fun-english-app.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const activeGrades = getActiveGradeIds();

  const routes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
  ];

  for (const grade of activeGrades) {
    const profile = getGradeProfile(grade);
    routes.push({
      url: `${BASE_URL}/${grade}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.95,
    });

    if (profile.student.showSemesterReview) {
      routes.push(
        { url: `${BASE_URL}/${grade}/semester/hk1`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
        { url: `${BASE_URL}/${grade}/semester/hk2`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 }
      );
    }

    for (const u of getAllReadyUnits(grade)) {
      routes.push({
        url: `${BASE_URL}/${grade}/unit/${u.id}`,
        lastModified: now,
        changeFrequency: 'monthly',
        priority: 0.85,
      });
    }

    if (profile.student.showMockExams) {
      const exams = getAllExams(grade);
      if (exams.length > 0) {
        routes.push({
          url: `${BASE_URL}/${grade}/exams`,
          lastModified: now,
          changeFrequency: 'weekly',
          priority: 0.9,
        });
        for (const ex of exams) {
          routes.push({
            url: `${BASE_URL}/${grade}/exams/${ex.id}`,
            lastModified: now,
            changeFrequency: 'monthly',
            priority: 0.8,
          });
        }
      }
    }
  }

  return routes;
}
