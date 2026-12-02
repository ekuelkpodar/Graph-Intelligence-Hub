import { useMemo, useState } from 'react';
import type { DbRow } from '../../lib/directory';

type FacetKey = 'models' | 'languages' | 'license_type' | 'deployment' | 'clouds' | 'lifecycle' | 'reasoning' | 'vector_search';

const FACETS: { key: FacetKey; label: string }[] = [
  { key: 'models', label: 'Data model' },
  { key: 'languages', label: 'Query language' },
  { key: 'license_type', label: 'Licence type' },
  { key: 'deployment', label: 'Deployment' },
  { key: 'clouds', label: 'Managed on cloud' },
  { key: 'reasoning', label: 'Reasoning' },
  { key: 'vector_search', label: 'Vector search' },
  { key: 'lifecycle', label: 'Lifecycle' },
];

const values = (row: DbRow, key: FacetKey): string[] => {
  const v = row[key];
  return Array.isArray(v) ? v : [v];
};

const LIFECYCLE_CLS: Record<string, string> = {
  archived: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
  deprecated: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  preview: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
};

export default function DbDirectory({ rows }: { rows: DbRow[] }) {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Record<FacetKey, Set<string>>>(
    () => Object.fromEntries(FACETS.map((f) => [f.key, new Set<string>()])) as Record<FacetKey, Set<string>>,
  );
  const [compare, setCompare] = useState<string[]>([]);

  const options = useMemo(() => {
    const o = {} as Record<FacetKey, [string, number][]>;
    for (const f of FACETS) {
      const counts = new Map<string, number>();
      for (const r of rows) for (const v of values(r, f.key)) counts.set(v, (counts.get(v) ?? 0) + 1);
      o[f.key] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    }
    return o;
  }, [rows]);

  const filtered = rows.filter((r) => {
    if (q && !`${r.name} ${r.summary} ${r.languages.join(' ')}`.toLowerCase().includes(q.toLowerCase())) return false;
    // Within a facet: OR. Across facets: AND.
    return FACETS.every((f) => selected[f.key].size === 0 || values(r, f.key).some((v) => selected[f.key].has(v)));
  });

  const toggle = (key: FacetKey, v: string) =>
    setSelected((s) => {
      const next = new Set(s[key]);
      next.has(v) ? next.delete(v) : next.add(v);
      return { ...s, [key]: next };
    });

  const toggleCompare = (id: string) =>
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 4 ? c : [...c, id]));

  const activeCount = FACETS.reduce((n, f) => n + selected[f.key].size, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="space-y-5 text-sm" role="group" aria-label="Filters">
        <div>
          <label htmlFor="db-q" className="font-medium">Search</label>
          <input
            id="db-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, language…"
            className="mt-1 w-full rounded-md border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700"
          />
        </div>
        {FACETS.map((f) => (
          <fieldset key={f.key}>
            <legend className="font-medium">{f.label}</legend>
            <ul className="mt-1 space-y-0.5">
              {options[f.key].map(([v, n]) => (
                <li key={v}>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={selected[f.key].has(v)} onChange={() => toggle(f.key, v)} />
                    <span>{v}</span>
                    <span className="text-slate-400">{n}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        {activeCount > 0 && (
          <button
            type="button"
            className="link"
            onClick={() => setSelected(Object.fromEntries(FACETS.map((f) => [f.key, new Set<string>()])) as Record<FacetKey, Set<string>>)}
          >
            Clear {activeCount} filter{activeCount > 1 ? 's' : ''}
          </button>
        )}
      </div>

      <div>
        <div className="sticky top-[104px] z-10 mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white/95 p-3 text-sm dark:border-slate-800 dark:bg-slate-950/95">
          <span aria-live="polite">
            {filtered.length} of {rows.length} databases
          </span>
          <span className="text-slate-400">·</span>
          <span>Compare: {compare.length ? compare.map((id) => rows.find((r) => r.id === id)!.name).join(', ') : 'select 2–4'}</span>
          {compare.length >= 2 && (
            <a className="rounded-md bg-violet-600 px-3 py-1 text-white no-underline hover:bg-violet-700" href={`/compare?ids=${compare.join(',')}`}>
              Compare {compare.length} →
            </a>
          )}
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {filtered.map((r) => (
            <li key={r.id} className="card flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <a href={r.url} className="link font-medium">{r.name}</a>
                {r.lifecycle !== 'active' && (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${LIFECYCLE_CLS[r.lifecycle] ?? ''}`}>{r.lifecycle}</span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {r.models.join(' · ')} — {r.languages.join(', ')}
              </p>
              <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600 dark:text-slate-400">{r.summary}</p>
              {r.successors.length > 0 && <p className="mt-2 text-xs">Successor: {r.successors.join(', ')}</p>}
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span>{r.license_type}</span>
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={compare.includes(r.id)}
                    disabled={!compare.includes(r.id) && compare.length >= 4}
                    onChange={() => toggleCompare(r.id)}
                  />
                  Compare
                </label>
              </div>
            </li>
          ))}
        </ul>
        {filtered.length === 0 && <p className="text-slate-500">No database matches all selected filters.</p>}
      </div>
    </div>
  );
}
