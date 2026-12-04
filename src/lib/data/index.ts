/**
 * The only place pages get data from.
 * Loads data/game (auto), applies data/overrides (manual fixes), validates everything with Zod.
 * Runs at build time only: nothing here ships to the browser unless a page passes it to an island.
 */
import type { z } from 'zod';
import * as S from './schema';
export type { Hero, Ability, Item, ShopBonuses, ChangelogEntry } from './schema';

import heroesRaw from '../../../data/game/heroes.json';
import itemsRaw from '../../../data/game/items.json';
import shopRaw from '../../../data/game/shop-bonuses.json';
import economyRaw from '../../../data/game/economy.json';
import metaRaw from '../../../data/game/meta.json';
import heroOverrides from '../../../data/overrides/heroes.json';
import itemOverrides from '../../../data/overrides/items.json';
import npcsRaw from '../../../data/game/npcs.json';
import heroStatsRaw from '../../../data/game/hero-stats.json';

function parse<T extends z.ZodType>(schema: T, data: unknown, file: string): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const issues = r.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid data in ${file}:\n${issues}`);
  }
  return r.data;
}

type Overrides = Record<string, Record<string, unknown> | string>;

function applyOverrides<T extends { slug: string }>(list: T[], overrides: Overrides, file: string): T[] {
  const bySlug = new Map(list.map((x) => [x.slug, x]));
  for (const [slug, fields] of Object.entries(overrides)) {
    if (slug.startsWith('$') || typeof fields !== 'object') continue;
    const target = bySlug.get(slug);
    if (!target) throw new Error(`${file}: unknown slug "${slug}"`);
    for (const [path, value] of Object.entries(fields)) {
      if (path.startsWith('$')) continue;
      const keys = path.split('.');
      let obj: Record<string, unknown> = target as unknown as Record<string, unknown>;
      for (const k of keys.slice(0, -1)) {
        if (typeof obj[k] !== 'object' || obj[k] === null) throw new Error(`${file}: "${slug}.${path}" does not exist`);
        obj = obj[k] as Record<string, unknown>;
      }
      const last = keys[keys.length - 1];
      if (!(last in obj)) throw new Error(`${file}: "${slug}.${path}" does not exist`);
      obj[last] = value;
    }
  }
  return list;
}

const clone = <T>(x: T): T => structuredClone(x);

export const heroes: S.Hero[] = parse(
  S.Hero.array(),
  applyOverrides(clone(heroesRaw) as S.Hero[], heroOverrides as Overrides, 'data/overrides/heroes.json'),
  'data/game/heroes.json',
);
export const items: S.Item[] = parse(
  S.Item.array(),
  applyOverrides(clone(itemsRaw) as S.Item[], itemOverrides as Overrides, 'data/overrides/items.json'),
  'data/game/items.json',
);
export const shopBonuses = parse(S.ShopBonuses, shopRaw, 'data/game/shop-bonuses.json');
export const economy = parse(S.Economy, economyRaw, 'data/game/economy.json');
export const meta = parse(S.Meta, metaRaw, 'data/game/meta.json');
export const npcs = parse(S.Npcs, npcsRaw, 'data/game/npcs.json');
export const heroStats = parse(S.HeroStats, heroStatsRaw, 'data/game/hero-stats.json');
export const heroStatsBySlug = new Map(heroStats.heroes.map((s) => [s.slug, s]));

export const changelog: S.ChangelogEntry[] = Object.entries(
  import.meta.glob('../../../data/changelog/*.json', { eager: true, import: 'default' }),
)
  .map(([file, data]) => parse(S.ChangelogEntry, data, file))
  .sort((a, b) => b.date.localeCompare(a.date));

export const heroBySlug = new Map(heroes.map((h) => [h.slug, h]));

/** Find a hero by a loosely written name ("Doorman" → "The Doorman"). */
export function findHero(nameOrSlug: string): S.Hero | undefined {
  const norm = (s: string) => s.toLowerCase().replace(/^the[\s-]+/, '').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  const key = norm(nameOrSlug);
  return heroes.find((h) => norm(h.slug) === key || norm(h.name) === key);
}

/** Compact hero data for calculators (keeps the HTML small). */
export function heroLite(h: S.Hero) {
  return {
    slug: h.slug,
    name: h.name,
    weapon: {
      bulletDamage: h.weapon.bulletDamage,
      pellets: h.weapon.pellets,
      fireRate: h.weapon.fireRate,
      clipSize: h.weapon.clipSize,
      reloadTime: h.weapon.reloadTime,
      falloffStart: h.weapon.falloffStart,
      falloffEnd: h.weapon.falloffEnd,
      falloffEndScale: h.weapon.falloffEndScale,
    },
    stats: { maxHealth: h.stats.maxHealth },
    perBoon: { bulletDamage: h.perBoon.bulletDamage, health: h.perBoon.health, spiritPower: h.perBoon.spiritPower },
    maxBoons: h.maxBoons,
    abilities: h.abilities.map((a) => ({
      slot: a.slot,
      name: a.name,
      cooldown: a.cooldown,
      damage: a.scaled
        .filter((s) => s.kind !== 'heal' && (s.base > 0 || s.spiritScaling > 0))
        .map((s) => ({ label: s.label, kind: s.kind, base: s.base, scaling: s.spiritScaling })),
    })),
  };
}
export type HeroLite = ReturnType<typeof heroLite>;
export const heroesLite = heroes.map(heroLite);
