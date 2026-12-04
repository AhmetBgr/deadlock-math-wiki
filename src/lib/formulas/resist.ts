/** Resistances, shred and amplification. All percentages are fractions (0.15 = 15%). */

/**
 * Stacking multiplicative sources (shred, resist items, proc chances…).
 * total = 1 − ∏(1 − xᵢ)   — e.g. 13% + 11% + 24% → 41.2% (not 48%).
 */
export function stackMultiplicative(values: number[]): number {
  return 1 - values.reduce((acc, x) => acc * (1 - x), 1);
}

/** Simple additive sum, for comparison with the multiplicative result. */
export const stackAdditive = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Enemy resist after shred. Can go below 0 (the target then takes extra damage). */
export const effectiveResist = (resist: number, shred: number) => resist - shred;

/** Damage after resist: dmg × (1 − resist). */
export const afterResist = (damage: number, resist: number) => damage * (1 - resist);

/** Effective HP against a damage type: hp / (1 − resist). */
export const effectiveHp = (hp: number, resist: number) => (resist >= 1 ? Infinity : hp / (1 - resist));
