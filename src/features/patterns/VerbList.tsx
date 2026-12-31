import type { GuidedVerb } from '@/types/schema';

export type VerbListEntry = GuidedVerb & { unitNumber?: number };

export function deduplicateVerbs(entries: VerbListEntry[]): VerbListEntry[] {
  const seen = new Set<string>();
  const result: VerbListEntry[] = [];
  for (const entry of entries) {
    const key = `${entry.base.trim().toLowerCase()}|${entry.past.trim().toLowerCase()}|${entry.meaning.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(entry);
  }
  return result;
}

export function VerbList({ entries, query = '' }: { entries: VerbListEntry[]; query?: string }) {
  const uniqueEntries = deduplicateVerbs(entries);
  const key = query.trim().toLowerCase();
  const matches = uniqueEntries.filter(({ base, past, meaning }) =>
    [base, past, meaning].some((text) => text.toLowerCase().includes(key))
  );
  if (!matches.length) {
    return <p className="p-4 text-lg">Chưa tìm thấy. Em thử gõ một từ ngắn hơn nhé!</p>;
  }
  return (
    <ul className="divide-y divide-teal-100 text-lg leading-snug">
      {matches.map((v) => (
        <li
          key={`${v.base.toLowerCase()}|${v.past.toLowerCase()}|${v.meaning.toLowerCase()}`}
          className="py-3 flex items-start justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="font-bold text-slate-800" lang="en-GB">
              {v.base} <span aria-hidden="true">→</span>{' '}
              <strong className="text-teal-800">{v.past}</strong>
            </div>
            <div className="text-slate-600">{v.meaning}</div>
          </div>
          {v.unitNumber !== undefined && (
            <span className="shrink-0 rounded-lg bg-teal-50 px-2 py-0.5 text-sm font-bold text-teal-800">
              U{v.unitNumber}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
