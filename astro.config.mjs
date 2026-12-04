// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import preact from '@astrojs/preact';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { readFileSync } from 'node:fs';

/** Hero list for the sidebar comes straight from the data files. */
const heroes = JSON.parse(readFileSync(new URL('./data/game/heroes.json', import.meta.url), 'utf8'))
  .map((/** @type {{name:string,slug:string}} */ h) => ({ label: h.name, link: `/heroes/${h.slug}/` }))
  .sort((/** @type {{label:string}} */ a, /** @type {{label:string}} */ b) => a.label.localeCompare(b.label));

export default defineConfig({
  // Set this to the production URL once hosting is decided (enables sitemap + canonical links).
  // site: 'https://example.pages.dev',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  markdown: {
    // Formulas ($...$, $...$) are rendered to HTML at build time: no JavaScript in the browser.
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
  },
  integrations: [
    starlight({
      title: 'Deadlock Math',
      description: 'Formulas, stats, calculators and hidden mechanics for Deadlock.',
      lastUpdated: false,
      pagination: false,
      customCss: ['katex/dist/katex.min.css', './src/styles/global.css'],
      components: {
        Head: './src/components/overrides/Head.astro',
      },
      sidebar: [
        {
          label: 'Heroes',
          items: [
            { label: 'Hero stats table', link: '/heroes/' },
            { label: 'Hero pages', collapsed: true, items: heroes },
          ],
        },
        { label: 'Calculators', items: [{ autogenerate: { directory: 'calculators' } }] },
        { label: 'Mechanics', items: [{ autogenerate: { directory: 'mechanics' } }] },
        { label: 'Economy & items', items: [{ autogenerate: { directory: 'economy' } }] },
        {
          label: 'Meta',
          items: [
            { label: 'Hero performance', link: '/meta/stats/' },
            { label: 'Data changelog', link: '/changelog/' },
          ],
        },
      ],
    }),
    preact(),
  ],
});
