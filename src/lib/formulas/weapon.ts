/** Gun damage formulas. */
import { stackMultiplicative, effectiveResist, afterResist } from './resist';

export interface WeaponBase {
  bulletDamage: number;
  pellets: number;
  /** Shots per second */
  fireRate: number;
  clipSize: number;
}

/** Bullet damage after N boons: base + perBoon × boons. */
export const bulletDamageAt = (base: number, perBoon: number, boons: number) => base + perBoon * boons;

/** DPS = bullet damage × pellets × shots per second. */
export const weaponDps = (w: Pick<WeaponBase, 'bulletDamage' | 'pellets' | 'fireRate'>) =>
  w.bulletDamage * w.pellets * w.fireRate;

/** Damage per magazine = bullet damage × pellets × magazine size. */
export const damagePerMagazine = (w: Pick<WeaponBase, 'bulletDamage' | 'pellets' | 'clipSize'>) =>
  w.bulletDamage * w.pellets * w.clipSize;

/** DPS including reload time: magazine damage / (time to empty + reload). */
export function sustainedDps(w: WeaponBase, reloadTime: number) {
  const dumpTime = w.clipSize / w.fireRate;
  return damagePerMagazine(w) / (dumpTime + reloadTime);
}

/**
 * Damage falloff multiplier at a distance (meters).
 * 100% until `start`, then linear down to `endScale` at `end`, flat after.
 */
export function falloffMultiplier(distance: number, start: number, end: number, endScale: number) {
  if (!(end > start) || distance <= start) return 1;
  if (distance >= end) return endScale;
  const t = (distance - start) / (end - start);
  return 1 + (endScale - 1) * t;
}

export interface GunCalcInput {
  bulletDamage: number;
  perBoon: number;
  boons: number;
  pellets: number;
  fireRate: number;
  clipSize: number;
  /** +% weapon damage from items (0.2 = 20%) */
  weaponDamage: number;
  /** +% fire rate from items */
  fireRateBonus: number;
  /** +% ammo from items (1 = +100%) */
  ammoBonus: number;
  /** Target bullet resist */
  enemyResist: number;
  /** Individual bullet-resist shred sources; stacked multiplicatively */
  shreds: number[];
}

export interface GunCalcResult {
  damageGrowth: number;
  totalBulletDamage: number;
  damagePerBullet: number;
  bulletsPerSecond: number;
  dps: number;
  magazine: number;
  magDumpTime: number;
  damagePerMagazine: number;
  totalShred: number;
  finalResist: number;
  finalDps: number;
  finalMagazineDamage: number;
}

/** Full gun calculation: growth, items, resist and shred. */
export function gunCalc(i: GunCalcInput): GunCalcResult {
  const damageGrowth = i.perBoon * i.boons;
  const totalBulletDamage = i.bulletDamage + damageGrowth;
  const damagePerBullet = totalBulletDamage * (1 + i.weaponDamage) * i.pellets;
  const bulletsPerSecond = i.fireRate * (1 + i.fireRateBonus);
  const dps = damagePerBullet * bulletsPerSecond;
  const magazine = Math.round(i.clipSize * (1 + i.ammoBonus));
  const magDumpTime = bulletsPerSecond > 0 ? magazine / bulletsPerSecond : 0;
  const totalShred = stackMultiplicative(i.shreds);
  const finalResist = effectiveResist(i.enemyResist, totalShred);
  return {
    damageGrowth,
    totalBulletDamage,
    damagePerBullet,
    bulletsPerSecond,
    dps,
    magazine,
    magDumpTime,
    damagePerMagazine: damagePerBullet * magazine,
    totalShred,
    finalResist,
    finalDps: afterResist(dps, finalResist),
    finalMagazineDamage: afterResist(damagePerBullet * magazine, finalResist),
  };
}
