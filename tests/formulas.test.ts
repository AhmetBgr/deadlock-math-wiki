/** Formula checks with hand-computed expected values. */
import { describe, expect, it } from 'vitest';
import * as F from '../src/lib/formulas';

const close = (a: number, b: number, digits = 2) => expect(a).toBeCloseTo(b, digits);

describe('hero scaling', () => {
  const hero = {
    weapon: { bulletDamage: 7, pellets: 1, fireRate: 3.97, clipSize: 12 },
    stats: { maxHealth: 580 },
    perBoon: { bulletDamage: 0.25, health: 28, spiritPower: 1.1 },
  };
  it('base DPS and DPM', () => {
    close(F.weaponDps(hero.weapon), 27.79);
    close(F.damagePerMagazine(hero.weapon), 84);
  });
  it('max level values', () => {
    const max = F.heroAtBoons(hero, 33);
    close(max.health, 1504);
    close(max.bulletDamage, 15.25);
    close(max.dps, 60.5425);
    close(max.damagePerMagazine, 183);
    close(F.growth(F.weaponDps(hero.weapon), max.dps), 1.178571, 5);
  });
  it('pellet heroes multiply by pellets', () => {
    close(F.damagePerMagazine({ bulletDamage: 4.6, pellets: 6, clipSize: 10 }), 276);
  });
});

describe('gun damage', () => {
  const gun = F.gunCalc({
    bulletDamage: 17.8,
    perBoon: 0.38,
    boons: 5,
    pellets: 1,
    fireRate: 3.81,
    clipSize: 14,
    weaponDamage: 0.2,
    fireRateBonus: 0,
    ammoBonus: 1,
    enemyResist: 0,
    shreds: [0, 0, 0, 0, 0],
  });
  it('growth and damage per bullet', () => {
    close(gun.damageGrowth, 1.9);
    close(gun.totalBulletDamage, 19.7);
    close(gun.damagePerBullet, 23.64);
  });
  it('DPS, magazine and dump time', () => {
    close(gun.dps, 90.0684, 4);
    expect(gun.magazine).toBe(28);
    close(gun.magDumpTime, 7.349081, 4);
    close(gun.finalDps, 90.0684, 4);
  });
  it('10% shred comparison', () => {
    close(F.afterResist(gun.dps, F.effectiveResist(0, 0.1)), 99.07524, 4);
  });
});

describe('spirit damage', () => {
  const r = F.spiritCalc({
    abilities: [
      { base: 90, scaling: 0.9 },
      { base: 190, scaling: 1.7 },
      { base: 15, scaling: 0.6 },
    ],
    spirit: 62,
    enemyResist: 0.15,
    shreds: [0, 0, 0, 0, 0, 0, 0],
    amp: 0,
  });
  it('raw damage', () => {
    close(r.abilities[0].raw, 145.8);
    close(r.abilities[1].raw, 295.4);
    close(r.abilities[2].raw, 52.2);
  });
  it('modified damage', () => {
    close(r.abilities[0].final, 123.93);
    close(r.abilities[1].final, 251.09);
    close(r.abilities[2].final, 44.37);
    close(r.totalFinal, 419.39);
  });
  it('damage per spirit', () => {
    close(r.abilities[0].perSpirit, 0.765, 4);
    close(r.totalPerSpirit, 2.72);
  });
  it('DoT', () => {
    const d = F.dotDuration(3, 0, 1);
    expect(d).toBe(4);
    close(F.dotTotal(r.abilities[0].final, d), 495.72);
  });
});

describe('mechanics', () => {
  it('multiplicative stacking vs additive', () => {
    close(F.stackMultiplicative([0.13, 0.11, 0.24, 0, 0, 0]), 0.411532, 6);
    close(F.stackAdditive([0.13, 0.11, 0.24]), 0.48);
  });
  it('proc bps required: tesla and capacitor', () => {
    close(F.procBpsRequired(0.15, 0.25), 26.6667, 3);
    close(F.procBpsRequired(0.2, 0.25), 20);
  });
  it('max HP reduction table', () => {
    close(F.maxHpReductionFraction(50, 500), 0.1);
    close(F.maxHpReductionFraction(50, 550), 0.090909, 5);
  });
  it('trooper soul split', () => {
    close(F.trooperSoulsPerPlayer(480, 1.3, 2), 312);
    close(F.trooperSoulsPerPlayer(480, 0.66, 6), 52.8);
  });
});

describe('economy & items', () => {
  it('boon item scaling', () => {
    close(F.boonItemValue(150, 4, 1), 154);
    close(F.boonItemValue(4, 0.06, 1), 4.06);
  });
  it('shop bonus tier increase', () => {
    close(F.tierIncrease(7, 9), 0.285714, 5);
  });
  it('shop bonus lookup', () => {
    const t = [
      { souls: 800, bonus: 7 },
      { souls: 1600, bonus: 9 },
    ];
    expect(F.shopBonusAt(t, 0)).toBe(0);
    expect(F.shopBonusAt(t, 1000)).toBe(7);
    expect(F.shopBonusAt(t, 1600)).toBe(9);
  });
  it('falloff is linear between start and end', () => {
    expect(F.falloffMultiplier(10, 20, 58, 0.1)).toBe(1);
    close(F.falloffMultiplier(39, 20, 58, 0.1), 0.55);
    expect(F.falloffMultiplier(80, 20, 58, 0.1)).toBe(0.1);
  });
});
