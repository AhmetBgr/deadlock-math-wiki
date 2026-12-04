import { z } from 'zod';

const Value = z.object({ key: z.string(), label: z.string(), value: z.number(), postfix: z.string() });

const ScaledValue = z.object({
  key: z.string(),
  label: z.string(),
  kind: z.enum(['damage', 'dps', 'heal']),
  base: z.number(),
  spiritScaling: z.number(),
});

export const Ability = z.object({
  slot: z.number(),
  name: z.string(),
  className: z.string(),
  type: z.string(),
  image: z.string().nullable(),
  description: z.string(),
  cooldown: z.number(),
  duration: z.number(),
  scaled: z.array(ScaledValue),
  /** Every gameplay value of the ability, straight from the game files */
  values: z.array(Value),
});

export const Hero = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  className: z.string(),
  color: z.string().nullable(),
  image: z.string().nullable(),
  card: z.string().nullable(),
  tags: z.array(z.string()),
  gunTag: z.string().nullable(),
  heroType: z.string().nullable(),
  complexity: z.number().nullable(),
  weapon: z.object({
    bulletDamage: z.number().positive(),
    pellets: z.number().positive(),
    fireRate: z.number().positive(),
    bulletsPerSecond: z.number(),
    clipSize: z.number().nonnegative(),
    reloadTime: z.number().nonnegative(),
    burstCount: z.number(),
    falloffStart: z.number(),
    falloffEnd: z.number(),
    falloffEndScale: z.number(),
    bulletSpeed: z.number(),
    critMultiplier: z.number(),
    dps: z.number(),
    dpsWithReload: z.number(),
    damagePerMagazine: z.number(),
  }),
  stats: z.object({
    maxHealth: z.number().positive(),
    healthRegen: z.number(),
    moveSpeed: z.number(),
    sprintSpeed: z.number(),
    stamina: z.number(),
    lightMelee: z.number(),
    heavyMelee: z.number(),
  }),
  perBoon: z.object({
    bulletDamage: z.number(),
    health: z.number(),
    spiritPower: z.number(),
    meleeDamage: z.number(),
    spiritResist: z.number(),
    bulletResist: z.number(),
  }),
  maxBoons: z.number().int().positive(),
  abilities: z.array(Ability),
});

export const Item = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  className: z.string(),
  slot: z.string(),
  tier: z.number(),
  cost: z.number(),
  active: z.boolean(),
  image: z.string().nullable(),
  stats: z.array(Value),
  boonScaling: z.array(z.object({ key: z.string(), label: z.string(), base: z.number(), perBoon: z.number(), postfix: z.string() })),
  proc: z.object({ chance: z.number(), cooldown: z.number() }).nullable(),
});

const ShopRow = z.object({ souls: z.number(), bonus: z.number() });
export const ShopBonuses = z.object({ weapon: z.array(ShopRow), vitality: z.array(ShopRow), spirit: z.array(ShopRow) });

export const Meta = z.object({ syncedAt: z.string(), clientVersion: z.number().nullable(), source: z.string() });

export const Economy = z.object({
  itemPricePerTier: z.array(z.number()),
  trooperKillShare: z.array(z.number()),
  heroKillShare: z.array(z.number()),
  objectives: z.record(z.string(), z.number()),
});

export const Npcs = z.object({
  camps: z.array(
    z.object({
      name: z.string(),
      health: z.number(),
      souls: z.number(),
      soulGrowthPerMinute: z.number(),
      damageGrowthPerMinute: z.number(),
      dps: z.number(),
    }),
  ),
  objectives: z.array(
    z.object({
      name: z.string(),
      health: z.number(),
      souls: z.number(),
      damageFromHeroes: z.number().nullable(),
      resistToTroopers: z.number().nullable(),
      empoweredHealth: z.array(z.number()).optional(),
      finalHealth: z.number().optional(),
      healthGrowthPerMinute: z.number().optional(),
      healthGrowthStartMinute: z.number().optional(),
    }),
  ),
  objectiveSoulSplitNearby: z.number(),
});

export const HeroStats = z.object({
  days: z.number(),
  totalMatches: z.number(),
  heroes: z.array(
    z.object({
      slug: z.string(),
      matches: z.number(),
      winRate: z.number(),
      pickRate: z.number(),
      kills: z.number(),
      deaths: z.number(),
      assists: z.number(),
      damage: z.number(),
      damageTaken: z.number(),
      netWorth: z.number(),
      lastHits: z.number(),
      bossDamage: z.number(),
      accuracy: z.number().nullable(),
    }),
  ),
});

export const ChangelogEntry = z.object({
  date: z.string(),
  clientVersion: z.number().nullable(),
  changes: z.array(
    z.object({
      kind: z.string(),
      name: z.string(),
      slug: z.string(),
      change: z.string().optional(),
      field: z.string().optional(),
      from: z.unknown().optional(),
      to: z.unknown().optional(),
    }),
  ),
});

export type Hero = z.infer<typeof Hero>;
export type Ability = z.infer<typeof Ability>;
export type Item = z.infer<typeof Item>;
export type ShopBonuses = z.infer<typeof ShopBonuses>;
export type ChangelogEntry = z.infer<typeof ChangelogEntry>;
export type HeroStats = z.infer<typeof HeroStats>;
