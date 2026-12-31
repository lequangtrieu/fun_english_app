import type { GuidedChoice } from '@/types/schema';

export function VerbList({ entries, query = '' }: { entries: GuidedChoice[]; query?: string }) {
  const key = query.trim().toLowerCase();
  const matches = entries.filter(({ base, past, meaning }) =>
    [base, past, meaning].some(text => text.toLowerCase().includes(key))
  );
  if (!matches.length) return <p className="p-4 text-lg">Chưa tìm thấy. Em thử gõ một từ ngắn hơn nhé!</p>;
  return (
    <ul className="divide-y divide-teal-100 text-lg leading-snug">
      {matches.map(v => (
        <li key={v.base} className="py-3">
          <div className="font-bold text-slate-800" lang="en-GB">
            {v.base} <span aria-hidden="true">→</span>{' '}
            <strong className="text-teal-800">{v.past}</strong>
          </div>
          <div className="text-slate-600">{v.meaning}</div>
        </li>
      ))}
    </ul>
  );
}
