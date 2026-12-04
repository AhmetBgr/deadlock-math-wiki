# Deadlock Math Wiki

A fast, static wiki for the math side of Deadlock: hero stats, damage formulas, calculators, charts and hidden mechanics.

- **Fast:** every page is pre-built HTML. Content pages ship no JavaScript except search. Calculator pages load about 35 KB gzip.
- **Always current:** heroes, weapons, abilities, items, shop bonuses, neutral camps and objectives sync from the game files every day; hero win/pick rates come from the last 30 days of public matches.
- **One place for visuals:** every color, font and size lives in `src/theme/theme.config.ts`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local site with live reload at http://localhost:4321 |
| `npm run build` | Production build into `dist/` (also validates all data) |
| `npm run preview` | Serve the production build locally |
| `npm test` | Formula tests |
| `npm run check` | TypeScript check |
| `npm run sync` | Pull the latest game data into `data/game/` and write a changelog entry |
| `npm run sync:dry` | Show what would change without writing anything |

## Changing how the site looks

Edit **`src/theme/theme.config.ts`**. It holds:

- `colors.dark` / `colors.light`: background, text, accent, borders, positive/negative, weapon/vitality/spirit colors
- `chart`: series colors for both modes, grid/axis colors, line width, chart height
- `table`: density, zebra rows, sticky header, tabular numbers
- `typography` and `layout`: fonts, content widths, sidebar width, corner radius

Run `npm run dev` and open **/theme-preview/**. It shows every color, the chart palette, a sample table and text styles live, in both themes. Components never hardcode colors. They read the CSS variables generated from this file (`src/theme/generate.ts`), and Starlight's own variables are mapped to the same tokens.

## Updating data

| Folder | How it changes |
|---|---|
| `data/game/` | **Automatic.** Written by `npm run sync` from the [Deadlock API](https://api.deadlock-api.com/docs) (game files + public match stats). Don't edit by hand. |
| `data/overrides/` | **Manual fix** for a single API value, e.g. `{ "kelvin": { "weapon.bulletDamage": 18.6 } }` |
| `data/changelog/` | Written by the sync. Every changed value, shown on `/changelog/` |

- **Automatic:** `.github/workflows/sync-data.yml` runs daily (and from the Actions tab via "Run workflow"). If anything changed, it runs the tests and build and then opens a pull request. Merge it and the site redeploys.
- **Manual:** edit `data/overrides/` to correct any value and push. Every build validates all data with Zod schemas (`src/lib/data/schema.ts`), so a typo stops the build with a clear message instead of publishing wrong numbers.

New heroes need no extra work. Every hero in the data gets a page and a sidebar entry, and appears in every table and calculator.

## Project layout

```
src/theme/          theme hub (theme.config.ts) + CSS variable generator
src/lib/formulas/   all game math, shared by tables, charts and calculators (tested in tests/)
src/lib/data/       loads data/, applies overrides, validates
src/components/     DataTable (sortable/filterable HTML table), Chart (uPlot), calculators/
src/pages/          hero table, generated hero pages, hero performance, changelog, theme preview
src/content/docs/   wiki articles (MDX): calculators, mechanics, economy
scripts/            sync-game-data.mjs
```

Formulas in articles use `$inline$` and `$$block$$` LaTeX. They are rendered at build time with KaTeX.

## Deploying (Cloudflare Pages)

1. Push the repo to GitHub.
2. In Cloudflare: Workers & Pages → Create → Pages → connect the repository.
3. Build command `npm run build`, output directory `dist`, environment variable `NODE_VERSION=24`.
4. Set `site` in `astro.config.mjs` to the final URL (enables the sitemap).

Any static host works the same way (GitHub Pages, Netlify, Vercel), since the build output is plain files.
