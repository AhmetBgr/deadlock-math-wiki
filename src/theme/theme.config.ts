/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  THEME HUB — the site's single source for every visual setting.  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Change values here and every page, table, chart and calculator updates.
 * Run `npm run dev` and open /theme-preview/ to see all tokens live in both themes.
 *
 * Colors take any CSS color: '#e9b35b', 'rgb(…)', 'oklch(…)'.
 * Components never hardcode a color; they read the CSS variables generated
 * from this file (see generate.ts).
 */

export interface ModeColors {
  /** Page background */
  bg: string;
  /** Cards, table header, inputs */
  surface: string;
  /** Hover, zebra rows, secondary surfaces */
  surfaceAlt: string;
  /** Lines and borders */
  border: string;
  /** Main text */
  text: string;
  /** Headings and emphasized text (highest contrast) */
  textStrong: string;
  /** Secondary text, captions */
  textMuted: string;
  /** Brand color: links, active items, buttons */
  accent: string;
  /** Accent text/foreground with strong contrast */
  accentHigh: string;
  /** Soft accent background (badges, highlights) */
  accentLow: string;
  /** Good/higher values */
  positive: string;
  /** Bad/lower values */
  negative: string;
  /** Warnings, estimates */
  warning: string;
  /** Background behind game icons (ability icons are white, so keep this dark in both modes) */
  iconBg: string;
  /** Stat categories (used in tables, charts and badges) */
  weapon: string;
  vitality: string;
  spirit: string;
}

export const theme = {
  colors: {
    dark: {
      bg: '#14151a',
      surface: '#1d1f26',
      surfaceAlt: '#262933',
      border: '#363a47',
      text: '#d6d9e0',
      textStrong: '#f4f5f7',
      textMuted: '#9097a6',
      accent: '#e9b35b',
      accentHigh: '#f7dcaa',
      accentLow: '#3d2f17',
      positive: '#5fcf8a',
      negative: '#f07167',
      warning: '#f2c14e',
      iconBg: '#262933',
      weapon: '#f0a03c',
      vitality: '#6cc76c',
      spirit: '#b98cf5',
    },
    light: {
      bg: '#ffffff',
      surface: '#f5f6f8',
      surfaceAlt: '#eceef2',
      border: '#d5d8df',
      text: '#2b2f38',
      textStrong: '#111318',
      textMuted: '#5e6575',
      accent: '#a86a0c',
      accentHigh: '#5c3a05',
      accentLow: '#fbecd2',
      positive: '#1d8a4a',
      negative: '#c8372d',
      warning: '#9a6b00',
      iconBg: '#2b2f38',
      weapon: '#b86a00',
      vitality: '#2f8a2f',
      spirit: '#7a45d1',
    },
  } satisfies Record<'dark' | 'light', ModeColors>,

  /** Chart colors. Series colors are used in order; keep them distinct in both modes. */
  chart: {
    dark: {
      series: ['#e9b35b', '#5fa8f5', '#f07167', '#5fcf8a', '#b98cf5', '#4fd1c5', '#f49bd0', '#c9d16b'],
      grid: '#2b2e39',
      axis: '#9097a6',
    },
    light: {
      series: ['#b5730c', '#2f6fc0', '#c8372d', '#1d8a4a', '#7a45d1', '#13877c', '#b8407f', '#77801a'],
      grid: '#e4e6eb',
      axis: '#5e6575',
    },
    /** Line width in px */
    lineWidth: 2,
    /** Chart height in px */
    height: 320,
  },

  table: {
    /** 'compact' | 'normal' | 'comfortable' */
    density: 'compact' as 'compact' | 'normal' | 'comfortable',
    /** Alternate row shading */
    zebra: true,
    /** Keep header visible while scrolling */
    stickyHeader: true,
    /** Use tabular (equal-width) digits for numbers */
    tabularNumbers: true,
  },

  typography: {
    /** System fonts: zero download, instant render. Replace to use a custom font. */
    fontSans:
      'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif',
    fontMono: 'ui-monospace, SFMono-Regular, "Cascadia Mono", Menlo, Consolas, monospace',
    /** Base text size */
    baseSize: '1rem',
  },

  layout: {
    /** Max width of article text */
    contentWidth: '52rem',
    /** Pages with wide tables/calculators use this width */
    wideContentWidth: '80rem',
    sidebarWidth: '17rem',
    radius: '6px',
  },
} as const;

export type Theme = typeof theme;
