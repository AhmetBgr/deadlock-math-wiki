/** Souls, procs and other economy / hidden-mechanic formulas. */

/** % increase from one shop-bonus tier to the next: next / prev − 1. */
export const tierIncrease = (prev: number, next: number) => (prev === 0 ? 0 : next / prev - 1);

/**
 * Bullets per second needed so a proc with `chance` and internal cooldown `icd`
 * triggers, on average, every time it comes off cooldown.
 * bps = (1 / chance) / (icd × (1 − cdr))
 */
export function procBpsRequired(chance: number, icd: number, cdr = 0) {
  const cd = icd * (1 - cdr);
  if (chance <= 0 || cd <= 0) return Infinity;
  return 1 / chance / cd;
}

/** Expected procs per second for a given fire rate (bounded by the internal cooldown). */
export function procsPerSecond(bps: number, chance: number, icd: number, cdr = 0) {
  const cd = icd * (1 - cdr);
  const expected = bps * chance;
  return cd > 0 ? Math.min(expected, 1 / cd) : expected;
}

/** Max-HP reduction as a fraction of the target's max HP. */
export const maxHpReductionFraction = (reduction: number, maxHp: number) => (maxHp <= 0 ? 0 : reduction / maxHp);

/**
 * Effective damage amplification from reducing max HP by a fraction r:
 * the same damage is worth 1 / (1 − r) as much.
 */
export const maxHpReductionAmp = (r: number) => (r >= 1 ? Infinity : 1 / (1 - r) - 1);

/** Souls each player gets from a trooper wave with N players sharing. */
export const trooperSoulsPerPlayer = (waveValue: number, share: number, players: number) =>
  players <= 0 ? 0 : (waveValue * share) / players;

/** Linear value at a minute: base + perMinute × minute. */
export const linearAtMinute = (base: number, perMinute: number, minute: number) => base + perMinute * minute;

/** Value of a shop bonus at a given amount of souls spent in a category (step table). */
export function shopBonusAt(table: { souls: number; bonus: number }[], spent: number) {
  let bonus = 0;
  for (const row of table) if (spent >= row.souls) bonus = row.bonus;
  return bonus;
}
