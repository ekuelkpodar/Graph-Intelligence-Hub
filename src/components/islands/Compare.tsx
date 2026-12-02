import { useEffect, useState } from 'react';
import type { DbRow } from '../../lib/directory';

const TRI: Record<string, string> = { yes: '✓ Yes', no: '✗ No', partial: '◐ Partial', unknown: '? Unknown' };

const ROWS: { label: string; get: (r: DbRow) => string }[] = [
  { label: 'Lifecycle', get: (r) => r.lifecycle + (r.successors.length ? ` → ${r.successors.join(', ')}` : '') },
  { label: 'Data models', get: (r) => r.models.join(', ') || '—' },
  { label: 'Query languages', get: (r) => r.languages.join(', ') || '—' },
  { label: 'ISO GQL conformance', get: (r) => r.gql ?? '—' },
  { label: 'SQL/PGQ conformance', get: (r) => r.sql_pgq ?? '—' },
  { label: 'Licence', get: (r) => `${r.license} (${r.license_type})` },
  { label: 'Deployment', get: (r) => r.deployment.join(', ') },
  { label: 'Managed on cloud', get: (r) => r.clouds.join(', ') || '—' },
  { label: 'Reasoning', get: (r) => TRI[r.reasoning] },
  { label: 'Vector search', get: (r) => TRI[r.vector_search] },
  { label: 'Full-text search', get: (r) => TRI[r.full_text] },
  { label: 'ACID transactions', get: (r) => TRI[r.acid] },
  { label: 'Horizontal scaling', get: (r) => TRI[r.horizontal_scaling] },
  { label: 'MCP server', get: (r) => TRI[r.mcp_server] },
  { label: 'Maintainer', get: (r) => r.maintainer ?? '—' },
  { label: 'Verification', get: (r) => (r.verification === 'verified' ? 'Verified' : 'Needs verification') },
];

export default function Compare({ rows }: { rows: DbRow[] }) {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const p = new URLSearchParams(location.search).get('ids') ?? '';
    setIds(p.split(',').filter((id) => rows.some((r) => r.id === id)).slice(0, 4));
  }, [rows]);

  const update = (next: string[]) => {
    setIds(next);
    const url = new URL(location.href);
    if (next.length) url.searchParams.set('ids', next.join(','));
    else url.searchParams.delete('ids');
    history.replaceState(null, '', url);
  };

  const chosen = ids.map((id) => rows.find((r) => r.id === id)!);
  const available = rows.filter((r) => !ids.includes(r.id));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="add-db" className="text-sm font-medium">Add a database</label>
        <select
          id="add-db"
          className="rounded-md border border-slate-300 bg-transparent px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
          value=""
          disabled={ids.length >= 4}
          onChange={(e) => e.target.value && update([...ids, e.target.value])}
        >
          <option value="">{ids.length >= 4 ? 'Maximum of 4' : 'Choose…'}</option>
          {available.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        {ids.length > 0 && (
          <button type="button" className="link text-sm" onClick={() => navigator.clipboard?.writeText(location.href)}>
            Copy shareable link
          </button>
        )}
      </div>

      {chosen.length === 0 ? (
        <p className="mt-6 text-slate-500">Pick up to four databases to compare them side by side.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="data min-w-[640px]">
            <thead>
              <tr>
                <th scope="col" className="w-48">Attribute</th>
                {chosen.map((r) => (
                  <th scope="col" key={r.id}>
                    <a href={r.url} className="link">{r.name}</a>
                    <button type="button" className="ml-2 text-xs text-slate-400 hover:text-rose-600" aria-label={`Remove ${r.name}`} onClick={() => update(ids.filter((x) => x !== r.id))}>
                      ✕
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {chosen.map((r) => (
                    <td key={r.id}>{row.get(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
