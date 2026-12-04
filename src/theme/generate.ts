/**
 * Turns theme.config.ts into CSS variables.
 * - `--dm-*`  variables are used by our own components (tables, charts, calculators).
 * - `--sl-*`  variables are Starlight's, so the docs shell follows the same theme.
 * You normally don't edit this file; edit theme.config.ts instead.
 */
import { theme, type ModeColors } from './theme.config';

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

const densityPad = { compact: '0.3rem 0.55rem', normal: '0.5rem 0.75rem', comfortable: '0.7rem 0.9rem' };

function modeVars(mode: 'dark' | 'light'): string {
  const c: ModeColors = theme.colors[mode];
  const ch = theme.chart[mode];
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(c)) vars[`--dm-${kebab(k)}`] = v;
  ch.series.forEach((v, i) => (vars[`--dm-chart-${i + 1}`] = v));
  vars['--dm-chart-count'] = String(ch.series.length);
  vars['--dm-chart-grid'] = ch.grid;
  vars['--dm-chart-axis'] = ch.axis;

  // Starlight mapping
  Object.assign(vars, {
    '--sl-color-accent-low': c.accentLow,
    '--sl-color-accent': c.accent,
    '--sl-color-accent-high': c.accentHigh,
    '--sl-color-white': c.textStrong,
    '--sl-color-gray-1': c.textStrong,
    '--sl-color-gray-2': c.text,
    '--sl-color-gray-3': c.textMuted,
    '--sl-color-gray-4': c.textMuted,
    '--sl-color-gray-5': c.border,
    '--sl-color-gray-6': c.surface,
    '--sl-color-gray-7': c.surfaceAlt,
    '--sl-color-black': c.bg,
    '--sl-color-bg': c.bg,
    '--sl-color-bg-nav': c.bg,
    '--sl-color-bg-sidebar': c.bg,
    '--sl-color-hairline': c.border,
    '--sl-color-hairline-light': c.border,
    '--sl-color-hairline-shade': c.border,
  });
  return Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join('');
}

function staticVars(): string {
  const { typography: t, layout: l, chart, table } = theme;
  const vars: Record<string, string> = {
    '--sl-font': t.fontSans,
    '--sl-font-mono': t.fontMono,
    '--sl-text-base': t.baseSize,
    '--sl-content-width': l.contentWidth,
    '--sl-sidebar-width': l.sidebarWidth,
    '--dm-wide-width': l.wideContentWidth,
    '--dm-radius': l.radius,
    '--dm-chart-line': `${chart.lineWidth}px`,
    '--dm-chart-height': `${chart.height}px`,
    '--dm-cell-pad': densityPad[table.density],
    '--dm-zebra': table.zebra ? '1' : '0',
    '--dm-sticky': table.stickyHeader ? 'sticky' : 'static',
    '--dm-num-variant': table.tabularNumbers ? 'tabular-nums' : 'normal',
  };
  return Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join('');
}

/** Complete CSS injected into every page's <head>. Starlight: dark = :root, light = [data-theme=light]. */
export const themeCss =
  `:root{${staticVars()}}` +
  `:root,::backdrop{${modeVars('dark')}}` +
  `:root[data-theme='light'],[data-theme='light'] ::backdrop{${modeVars('light')}}`;
