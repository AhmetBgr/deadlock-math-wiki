#!/usr/bin/env node
/**
 * Pulls current game data from the community Deadlock API (extracted from game files)
 * and writes normalized JSON into data/game/. Never edit data/game/ by hand:
 * use data/overrides/ (fix a value) or data/manual/ (add data the API lacks).
 *
 * Usage:  npm run sync            → fetch, write data/game/*, write a changelog entry if anything changed
 *         npm run sync -- --dry   → fetch and print the diff only
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const API = 'https://api.deadlock-api.com/v1/assets';
const ROOT = new URL('../data/', import.meta.url);
const GAME = new URL('game/', ROOT);
const CHANGELOG = new URL('changelog/', ROOT);
const DRY = process.argv.includes('--dry');

/** Source engine units → meters */
const UNITS_PER_METER = 39.37;

const get = (path) => getUrl(`${API}/${path}`);
async function getUrl(url) {
  const path = url;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt >= 3) throw new Error(`GET ${path} failed: ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

const num = (v) => {
  if (v === undefined || v === null || v === '') return 0;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : 0;
};
const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d;
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const stripHtml = (s) =>
  String(s ?? '')
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Ability properties that are engine plumbing, not gameplay values. */
const NOISE = /Camera|Model|Particle|Sound|Anim|Height|Offset|TickRate|Damping|Angle|Threshold|^Ability(CastDelay|CastRange|UnitTargetLimit|CooldownBetweenCharge|Charges)$|Search|Trail|Projectile|Debug|Visual|Interval|Cleave|Penalty|Channel|PostCast|CastDuration/;
const splitWords = (k) => k.replace(/([a-z])([A-Z])/g, '$1 $2');

function normalizeAbility(a, slot) {
  const props = a.properties ?? {};
  const scaled = [];
  for (const [key, p] of Object.entries(props)) {
    const sf = p?.scale_function;
    if (!sf || !sf.stat_scale) continue;
    let kind = null;
    if (sf.class_name === 'scale_function_tech_damage') kind = /DPS|PerSecond/i.test(key) ? 'dps' : 'damage';
    else if (/healing/i.test(sf.class_name ?? '')) kind = 'heal';
    if (!kind) continue;
    scaled.push({ key, label: p.label || key, kind, base: round(num(p.value)), spiritScaling: round(num(sf.stat_scale)) });
  }
  const values = [];
  for (const [key, p] of Object.entries(props)) {
    if (!p || p.value === undefined || p.value === null || typeof p.value === 'object') continue;
    const v = num(p.value);
    if (!v || NOISE.test(key)) continue;
    values.push({ key, label: p.label || splitWords(key), value: round(v), postfix: p.postfix ?? '' });
  }
  const cd = props.AbilityCooldown ? num(props.AbilityCooldown.value) : 0;
  const duration = props.AbilityDuration ? num(props.AbilityDuration.value) : 0;
  return {
    slot,
    name: a.name,
    className: a.class_name,
    type: a.ability_type ?? (slot === 4 ? 'ultimate' : 'signature'),
    image: a.image_webp ?? a.image ?? null,
    description: stripHtml(a.description?.desc).slice(0, 400),
    cooldown: round(cd),
    duration: round(duration),
    scaled,
    values,
  };
}

function normalizeHero(h, byClass) {
  const s = Object.fromEntries(Object.entries(h.starting_stats ?? {}).map(([k, v]) => [k, num(v?.value)]));
  const up = h.standard_level_up_upgrades ?? {};
  const w = byClass[h.items?.weapon_primary]?.weapon_info ?? {};
  const levels = Object.values(h.level_info ?? {});
  const abilities = [1, 2, 3, 4]
    .map((i) => byClass[h.items?.[`signature${i}`]])
    .map((a, i) => (a ? normalizeAbility(a, i + 1) : null))
    .filter(Boolean);
  return {
    id: h.id,
    slug: slugify(h.name),
    name: h.name,
    className: h.class_name,
    color: h.colors?.style_hex ?? null,
    image: h.images?.icon_image_small_webp ?? h.images?.icon_image_small ?? null,
    card: h.images?.icon_hero_card_webp ?? null,
    tags: h.tags ?? [],
    gunTag: h.gun_tag ?? null,
    heroType: h.hero_type ?? null,
    complexity: h.complexity ?? null,
    weapon: {
      bulletDamage: round(num(w.bullet_damage)),
      pellets: num(w.bullets) || 1,
      fireRate: round(num(w.shots_per_second)),
      bulletsPerSecond: round(num(w.bullets_per_second)),
      clipSize: num(w.clip_size),
      reloadTime: round(num(w.reload_duration)),
      burstCount: num(w.burst_shot_count) || 1,
      falloffStart: round(num(w.damage_falloff_start_range) / UNITS_PER_METER, 2),
      falloffEnd: round(num(w.damage_falloff_end_range) / UNITS_PER_METER, 2),
      falloffEndScale: round(num(w.damage_falloff_end_scale)),
      bulletSpeed: round(num(w.bullet_speed) / UNITS_PER_METER, 1),
      critMultiplier: round(num(w.crit_bonus_start) || 1),
      dps: round(num(w.damage_per_second), 3),
      dpsWithReload: round(num(w.damage_per_second_with_reload), 3),
      damagePerMagazine: round(num(w.damage_per_magazine), 3),
    },
    stats: {
      maxHealth: num(s.max_health),
      healthRegen: num(s.base_health_regen),
      moveSpeed: num(s.max_move_speed),
      sprintSpeed: num(s.sprint_speed),
      stamina: num(s.stamina),
      lightMelee: num(s.light_melee_damage),
      heavyMelee: num(s.heavy_melee_damage),
    },
    perBoon: {
      bulletDamage: round(num(up.MODIFIER_VALUE_BASE_BULLET_DAMAGE_FROM_LEVEL)),
      health: round(num(up.MODIFIER_VALUE_BASE_HEALTH_FROM_LEVEL)),
      spiritPower: round(num(up.MODIFIER_VALUE_TECH_POWER)),
      meleeDamage: round(num(up.MODIFIER_VALUE_BASE_MELEE_DAMAGE_FROM_LEVEL)),
      spiritResist: round(num(up.MODIFIER_VALUE_TECH_RESIST)),
      bulletResist: round(num(up.MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST)),
    },
    maxBoons: levels.filter((l) => l.use_standard_upgrade).length,
    abilities,
  };
}

function normalizeItem(i) {
  const stats = [];
  for (const [key, p] of Object.entries(i.properties ?? {})) {
    if (!p || !p.label) continue;
    const v = num(p.value);
    if (!v) continue;
    stats.push({ key, label: p.label, value: round(v), postfix: p.postfix ?? '' });
  }
  const boonScaling = [];
  for (const [key, p] of Object.entries(i.properties ?? {})) {
    const sf = p?.scale_function;
    if (!sf || !sf.stat_scale) continue;
    const byBoons = sf.specific_stat_scale_type === 'ELevelUpBoons' || sf.class_name === 'scale_function_healing_boon_scale';
    if (byBoons) boonScaling.push({ key, label: p.label || splitWords(key), base: round(num(p.value)), perBoon: round(num(sf.stat_scale)), postfix: p.postfix ?? '' });
  }
  const pr = i.properties ?? {};
  const proc = pr.ProcChance ? { chance: round(num(pr.ProcChance.value) / 100), cooldown: round(num(pr.ProcCooldown?.value)) } : null;
  return {
    id: i.id,
    slug: slugify(i.name),
    name: i.name,
    className: i.class_name,
    slot: i.item_slot_type,
    tier: i.item_tier,
    cost: num(i.cost),
    active: !!i.is_active_item,
    image: i.shop_image_webp ?? i.image_webp ?? null,
    stats,
    boonScaling,
    proc,
  };
}

/* ---------- NPCs ---------- */
function normalizeNpcs(npcs, generic) {
  const by = Object.fromEntries(npcs.map((n) => [n.class_name, n]));
  const camp = (c, name) => {
    const n = by[c];
    if (!n) return null;
    return {
      name,
      health: num(n.max_health),
      souls: num(n.gold_reward),
      soulGrowthPerMinute: round(num(n.gold_reward_bonus_percent_per_minute) / 100),
      damageGrowthPerMinute: round(num(n.neutral_damage_growth?.subclass?.damage_growth_pct_per_min) / 100),
      dps: round(num(n.weapon_info?.damage_per_second), 3),
    };
  };
  const op = generic.objective_params ?? {};
  const obj = (c, name, souls, extra = {}) => {
    const n = by[c];
    if (!n) return null;
    return {
      name,
      health: num(n.max_health ?? n.max_health_generator),
      souls: num(souls),
      damageFromHeroes: n.player_damage_resist_pct !== undefined ? round(-num(n.player_damage_resist_pct) / 100) : null,
      resistToTroopers: n.trooper_damage_resist_pct !== undefined ? round(num(n.trooper_damage_resist_pct) / 100) : null,
      ...extra,
    };
  };
  const walker = by.npc_boss_tier2;
  const patron = by.npc_boss_tier3;
  const shrine = by.destroyable_building;
  return {
    camps: [camp('neutral_trooper_weak', 'Small camp'), camp('neutral_trooper_normal', 'Medium camp'), camp('neutral_trooper_strong', 'Large camp'), camp('neutral_sinners_sacrifice', "Sinner's Sacrifice")].filter(Boolean),
    objectives: [
      obj('npc_boss_tier1', 'Guardian', op.tier1_gold_kill),
      obj('npc_boss_tier2', 'Walker', op.tier2_gold_kill, {
        empoweredHealth: [num(walker?.empowered_modifier_level1?.subclass?.max_health), num(walker?.empowered_modifier_level2?.subclass?.max_health)].filter(Boolean),
      }),
      obj('npc_barrack_boss', 'Base Guardian', op.base_guardians_gold_kill),
      shrine && { name: 'Shrine', health: num(shrine.max_health_generator), souls: num(op.shrines_gold_kill), damageFromHeroes: null, resistToTroopers: null, finalHealth: num(shrine.max_health_final) },
      obj('npc_boss_tier3', 'Patron', 0, {
        healthGrowthPerMinute: num(patron?.objective_health_growth_phase1?.subclass?.growth_per_minute),
        healthGrowthStartMinute: num(patron?.objective_health_growth_phase1?.subclass?.growth_start_time_in_minutes),
      }),
    ].filter(Boolean),
    objectiveSoulSplitNearby: round(num(op.near_player_split_pct) / 100),
  };
}

/** Aggregated public match stats per hero (last 30 days). Changes every day; not part of the changelog. */
function normalizeHeroStats(rows, heroes, days) {
  const total = rows.reduce((s, r) => s + num(r.matches), 0) / 12; // 12 players per match
  const byId = Object.fromEntries(heroes.map((h) => [h.id, h]));
  return {
    days,
    totalMatches: Math.round(total),
    heroes: rows
      .filter((r) => byId[r.hero_id])
      .map((r) => {
        const m = num(r.matches) || 1;
        const shots = num(r.total_shots_hit) + num(r.total_shots_missed);
        return {
          slug: byId[r.hero_id].slug,
          matches: num(r.matches),
          winRate: round(num(r.wins) / m, 4),
          pickRate: round(num(r.matches) / total, 4),
          kills: round(num(r.total_kills) / m, 2),
          deaths: round(num(r.total_deaths) / m, 2),
          assists: round(num(r.total_assists) / m, 2),
          damage: Math.round(num(r.total_player_damage) / m),
          damageTaken: Math.round(num(r.total_player_damage_taken) / m),
          netWorth: Math.round(num(r.total_net_worth) / m),
          lastHits: round(num(r.total_last_hits) / m, 1),
          bossDamage: Math.round(num(r.total_boss_damage) / m),
          accuracy: shots ? round(num(r.total_shots_hit) / shots, 4) : null,
        };
      })
      .sort((a, b) => a.slug.localeCompare(b.slug)),
  };
}

/* ---------- diff ---------- */
function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) {
      v.forEach((x, i) => {
        const id = x && typeof x === 'object' ? (x.key ?? x.className ?? x.slot ?? i) : i;
        if (x && typeof x === 'object') flatten(x, `${key}[${id}]`, out);
        else out[`${key}[${i}]`] = x;
      });
    } else if (v && typeof v === 'object') flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}
const IGNORE = /(image|card|description|color)$/i;

function diffList(kind, oldList, newList) {
  const changes = [];
  const oldBy = Object.fromEntries((oldList ?? []).map((x) => [x.slug, x]));
  const newBy = Object.fromEntries(newList.map((x) => [x.slug, x]));
  for (const slug of Object.keys(newBy)) {
    if (!oldBy[slug]) {
      changes.push({ kind, name: newBy[slug].name, slug, change: 'added' });
      continue;
    }
    const a = flatten(oldBy[slug]);
    const b = flatten(newBy[slug]);
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (IGNORE.test(key)) continue;
      if (JSON.stringify(a[key]) !== JSON.stringify(b[key]))
        changes.push({ kind, name: newBy[slug].name, slug, field: key, from: a[key] ?? null, to: b[key] ?? null });
    }
  }
  for (const slug of Object.keys(oldBy))
    if (!newBy[slug]) changes.push({ kind, name: oldBy[slug].name, slug, change: 'removed' });
  return changes;
}

const withSlugs = (list) => (list ?? []).map((x) => ({ ...x, slug: slugify(x.name) }));

async function readJson(url, fallback) {
  return existsSync(url) ? JSON.parse(await readFile(url, 'utf8')) : fallback;
}
const writeJson = (url, data) => writeFile(url, JSON.stringify(data, null, 2) + '\n');

/* ---------- main ---------- */
console.log('Fetching from', API);
const STATS_DAYS = 30;
const since = Math.floor(Date.now() / 1000) - STATS_DAYS * 86400;
const [rawHeroes, rawItems, generic, versions, rawNpcs, rawStats] = await Promise.all([
  get('heroes'),
  get('items'),
  get('generic-data'),
  get('client-versions').catch(() => []),
  get('npc-units'),
  getUrl(`https://api.deadlock-api.com/v1/analytics/hero-stats?min_unix_timestamp=${since}`).catch((e) => {
    console.warn('Hero stats unavailable, keeping previous file:', e.message);
    return null;
  }),
]);
const byClass = Object.fromEntries(rawItems.map((i) => [i.class_name, i]));

const heroes = rawHeroes
  .filter((h) => h.player_selectable && !h.disabled && !h.in_development)
  .map((h) => normalizeHero(h, byClass))
  .sort((a, b) => a.name.localeCompare(b.name));

const items = rawItems
  .filter((i) => i.type === 'upgrade' && i.shopable)
  .map(normalizeItem)
  .sort((a, b) => a.slot.localeCompare(b.slot) || a.tier - b.tier || a.name.localeCompare(b.name));

const ref = rawHeroes.find((h) => h.player_selectable && !h.disabled && h.cost_bonuses);
const shopBonuses = Object.fromEntries(
  Object.entries(ref?.cost_bonuses ?? {}).map(([slot, rows]) => [
    slot,
    rows.map((r) => ({ souls: num(r.gold_threshold), bonus: num(r.bonus) })),
  ]),
);

const economy = {
  itemPricePerTier: generic.item_price_per_tier ?? [],
  trooperKillShare: generic.trooper_kill_gold_share_frac ?? [],
  heroKillShare: generic.hero_kill_gold_share_frac ?? [],
  objectives: generic.objective_params ?? {},
};

const npcs = normalizeNpcs(rawNpcs, generic);
const heroStats = rawStats ? normalizeHeroStats(rawStats, heroes, STATS_DAYS) : null;

const clientVersion = Array.isArray(versions) && versions.length ? Math.max(...versions.map(Number)) : null;

// Basic sanity check: refuse to overwrite good data with an obviously broken response.
if (heroes.length < 20 || heroes.some((h) => !h.weapon.bulletDamage || !h.stats.maxHealth)) {
  console.error('Sanity check failed (too few heroes or missing weapon/health). Nothing written.');
  process.exit(1);
}

const oldHeroes = await readJson(new URL('heroes.json', GAME), null);
const oldItems = await readJson(new URL('items.json', GAME), null);
const oldShop = await readJson(new URL('shop-bonuses.json', GAME), null);
const oldNpcs = await readJson(new URL('npcs.json', GAME), null);

const changes = [
  ...(oldHeroes ? diffList('hero', oldHeroes, heroes) : []),
  ...(oldItems ? diffList('item', oldItems, items) : []),
];
if (oldNpcs) {
  for (const key of ['camps', 'objectives']) changes.push(...diffList(key === 'camps' ? 'neutral' : 'objective', withSlugs(oldNpcs[key]), withSlugs(npcs[key])));
}
if (oldShop && JSON.stringify(oldShop) !== JSON.stringify(shopBonuses))
  changes.push({ kind: 'shop', name: 'Shop bonuses', slug: 'shop-bonuses', field: 'table', from: null, to: null });

console.log(`${heroes.length} heroes, ${items.length} shop items, client version ${clientVersion ?? '?'}`);
console.log(oldHeroes ? `${changes.length} changes since last sync` : 'First sync (no previous data)');
for (const c of changes.slice(0, 40))
  console.log(' ', c.kind, c.name, c.change ?? `${c.field}: ${c.from} → ${c.to}`);
if (changes.length > 40) console.log(`  … and ${changes.length - 40} more`);

if (DRY) process.exit(0);

await mkdir(GAME, { recursive: true });
// Match stats move every day; they are refreshed on every sync but don't count as game changes.
if (heroStats) await writeJson(new URL('hero-stats.json', GAME), heroStats);

const firstSync = !oldHeroes || !oldNpcs;
if (!firstSync && changes.length === 0) {
  console.log('No game data changes. Only match stats were refreshed.');
  process.exit(0);
}

await mkdir(CHANGELOG, { recursive: true });
const syncedAt = new Date().toISOString();
await writeJson(new URL('heroes.json', GAME), heroes);
await writeJson(new URL('items.json', GAME), items);
await writeJson(new URL('shop-bonuses.json', GAME), shopBonuses);
await writeJson(new URL('economy.json', GAME), economy);
await writeJson(new URL('npcs.json', GAME), npcs);
await writeJson(new URL('meta.json', GAME), { syncedAt, clientVersion, source: API });

if (changes.length) {
  const date = syncedAt.slice(0, 10);
  const file = new URL(`${date}.json`, CHANGELOG);
  const prev = await readJson(file, { date, clientVersion, changes: [] });
  await writeJson(file, { date, clientVersion, changes: [...prev.changes, ...changes] });
  console.log(`Changelog written: data/changelog/${date}.json`);
}
console.log('Done.');
