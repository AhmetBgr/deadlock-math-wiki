/** Hero growth over boons, and boon-scaling items. */
import { weaponDps, damagePerMagazine } from './weapon';

export interface HeroScalingInput {
  weapon: { bulletDamage: number; pellets: number; fireRate: number; clipSize: number };
  stats: { maxHealth: number };
  perBoon: { bulletDamage: number; health: number; spiritPower: number };
}

export interface HeroAtBoons {
  boons: number;
  bulletDamage: number;
  health: number;
  spiritPower: number;
  dps: number;
  damagePerMagazine: number;
}

/** Hero stats after N boons. */
export function heroAtBoons(h: HeroScalingInput, boons: number): HeroAtBoons {
  const bulletDamage = h.weapon.bulletDamage + h.perBoon.bulletDamage * boons;
  const w = { ...h.weapon, bulletDamage };
  return {
    boons,
    bulletDamage,
    health: h.stats.maxHealth + h.perBoon.health * boons,
    spiritPower: h.perBoon.spiritPower * boons,
    dps: weaponDps(w),
    damagePerMagazine: damagePerMagazine(w),
  };
}

/** Relative growth from base to max: (max − base) / base. */
export const growth = (base: number, max: number) => (base === 0 ? 0 : (max - base) / base);

/** Items that scale with boons: base + perBoon × boons. */
export const boonItemValue = (base: number, perBoon: number, boons: number) => base + perBoon * boons;

/** Integer range helper for chart x-axes. */
export const range = (from: number, to: number, step = 1) => {
  const out: number[] = [];
  for (let x = from; x <= to + 1e-9; x += step) out.push(Math.round(x * 1e6) / 1e6);
  return out;
};
