/** Small presentation helpers shared by pages and islands. */

export const humanize = (key: string) => key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export const TRI_LABEL: Record<string, string> = { yes: 'Yes', no: 'No', partial: 'Partial', unknown: 'Unknown' };

export function formatValue(v: unknown): string {
  if (v == null || v === '') return '—';
  if (Array.isArray(v)) return v.length ? v.map(formatValue).join(', ') : '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'string' && v in TRI_LABEL) return TRI_LABEL[v];
  return String(v);
}

export const LIFECYCLE_STYLE: Record<string, string> = {
  active: 'border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-300',
  preview: 'border-sky-300 text-sky-800 dark:border-sky-700 dark:text-sky-300',
  deprecated: 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-600 dark:bg-amber-950 dark:text-amber-200',
  archived: 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-600 dark:bg-rose-950 dark:text-rose-200',
  unknown: 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400',
};
