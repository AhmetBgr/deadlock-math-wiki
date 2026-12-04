/** Number formatting shared by tables, charts and calculators. */
export type Format = 'int' | 'num1' | 'num2' | 'num3' | 'pct' | 'pct1' | 'text' | 'sec' | 'm';

export function fmt(v: unknown, f: Format = 'num2'): string {
  if (v === null || v === undefined || v === '') return '—';
  if (f === 'text' || typeof v !== 'number') return String(v);
  if (!Number.isFinite(v)) return '∞';
  switch (f) {
    case 'int':
      return Math.round(v).toLocaleString('en-US');
    case 'num1':
      return trim(v.toFixed(1));
    case 'num3':
      return trim(v.toFixed(3));
    case 'pct':
      return `${trim((v * 100).toFixed(0))}%`;
    case 'pct1':
      return `${trim((v * 100).toFixed(1))}%`;
    case 'sec':
      return `${trim(v.toFixed(2))}s`;
    case 'm':
      return `${trim(v.toFixed(1))}m`;
    default:
      return trim(v.toFixed(2));
  }
}
const trim = (s: string) => (s.includes('.') ? s.replace(/\.?0+$/, '') : s);
