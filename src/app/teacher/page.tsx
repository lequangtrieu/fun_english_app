import { redirect } from 'next/navigation';
import { getActiveGradeIds } from '@/lib/content/loader';

export default function TeacherHomeRedirectPage() {
  const activeGrades = getActiveGradeIds();
  const defaultGrade = activeGrades[0] ?? 'e5';
  redirect(`/teacher/${defaultGrade}`);
}
