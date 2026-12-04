/** Spirit (ability) damage formulas. */
import { stackMultiplicative, effectiveResist } from './resist';

/** Raw ability damage = base + spirit scaling × spirit power. */
export const abilityDamage = (base: number, scaling: number, spirit: number) => base + scaling * spirit;

export interface SpiritAbilityInput {
  name?: string;
  base: number;
  scaling: number;
}

export interface SpiritCalcInput {
  abilities: SpiritAbilityInput[];
  spirit: number;
  enemyResist: number;
  /** Spirit-resist shred sources; stacked multiplicatively */
  shreds: number[];
  /** +% spirit damage (spirit amp, Escalating Exposure stacks…) */
  amp: number;
}

export interface SpiritAbilityResult {
  name?: string;
  raw: number;
  final: number;
  /** Final damage gained per 1 spirit power */
  perSpirit: number;
}

export interface SpiritCalcResult {
  totalShred: number;
  finalResist: number;
  multiplier: number;
  abilities: SpiritAbilityResult[];
  totalRaw: number;
  totalFinal: number;
  totalPerSpirit: number;
}

/** Spirit damage: final = raw × (1 + amp) × (1 − (resist − shred)). */
export function spiritCalc(i: SpiritCalcInput): SpiritCalcResult {
  const totalShred = stackMultiplicative(i.shreds);
  const finalResist = effectiveResist(i.enemyResist, totalShred);
  const multiplier = (1 + i.amp) * (1 - finalResist);
  const abilities = i.abilities.map((a) => {
    const raw = abilityDamage(a.base, a.scaling, i.spirit);
    return { name: a.name, raw, final: raw * multiplier, perSpirit: a.scaling * multiplier };
  });
  const sum = (k: keyof SpiritAbilityResult) => abilities.reduce((s, a) => s + (a[k] as number), 0);
  return {
    totalShred,
    finalResist,
    multiplier,
    abilities,
    totalRaw: sum('raw'),
    totalFinal: sum('final'),
    totalPerSpirit: sum('perSpirit'),
  };
}

/** DoT: total duration = base × (1 + duration%) + flat added seconds. */
export const dotDuration = (base: number, durationBonus: number, added: number) =>
  base * (1 + durationBonus) + added;

/** Total DoT damage = damage per second × duration. */
export const dotTotal = (dps: number, duration: number) => dps * duration;
