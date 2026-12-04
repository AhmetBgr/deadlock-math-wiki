/** Gun damage calculator with marginal-gain comparison and a chart. */
import { useMemo } from 'preact/hooks';
import type { HeroLite } from '~/lib/data';
import { gunCalc, stackMultiplicative, range, type GunCalcInput } from '~/lib/formulas';
import { fmt } from '~/lib/format';
import Chart from '../Chart';
import { NumberField, PercentList, SelectField, Stat, Steps, useListParam, useNumberParam, useStringParam } from './ui';

export default function GunCalculator({ heroes, defaultHero = 'kelvin' }: { heroes: HeroLite[]; defaultHero?: string }) {
  const [slug, setSlug] = useStringParam('hero', defaultHero);
  const hero = heroes.find((h) => h.slug === slug) ?? heroes[0];
  const [boons, setBoons] = useNumberParam('boons', 0);
  const [weaponDamage, setWeaponDamage] = useNumberParam('wd', 0);
  const [fireRateBonus, setFireRate] = useNumberParam('fr', 0);
  const [ammoBonus, setAmmo] = useNumberParam('ammo', 0);
  const [enemyResist, setResist] = useNumberParam('res', 0);
  const [shreds, setShreds] = useListParam('shred', []);

  const input: GunCalcInput = {
    bulletDamage: hero.weapon.bulletDamage,
    perBoon: hero.perBoon.bulletDamage,
    boons: Math.min(boons, hero.maxBoons),
    pellets: hero.weapon.pellets,
    fireRate: hero.weapon.fireRate,
    clipSize: hero.weapon.clipSize,
    weaponDamage,
    fireRateBonus,
    ammoBonus,
    enemyResist,
    shreds,
  };
  const r = gunCalc(input);
  const base = gunCalc({ ...input, weaponDamage: 0, fireRateBonus: 0, ammoBonus: 0, shreds: [] });

  // What gives more DPS right now?
  const options = [
    { label: '+10% bullet shred', r: gunCalc({ ...input, shreds: [...shreds, 0.1] }) },
    { label: '+20% weapon damage', r: gunCalc({ ...input, weaponDamage: weaponDamage + 0.2 }) },
    { label: '+10% fire rate', r: gunCalc({ ...input, fireRateBonus: fireRateBonus + 0.1 }) },
    { label: '+1 boon', r: gunCalc({ ...input, boons: Math.min(hero.maxBoons, input.boons + 1) }) },
  ].map((o) => ({ ...o, gain: o.r.finalDps / r.finalDps - 1 }));
  const best = Math.max(...options.map((o) => o.gain));

  const xs = useMemo(() => range(0, hero.maxBoons), [hero.maxBoons]);
  const series = useMemo(
    () => [
      { label: 'Final DPS (your setup)', values: xs.map((b) => gunCalc({ ...input, boons: b }).finalDps) },
      { label: 'Base DPS (no items)', values: xs.map((b) => gunCalc({ ...input, boons: b, weaponDamage: 0, fireRateBonus: 0, shreds: [] }).finalDps), dashed: true },
    ],
    [xs, hero.slug, weaponDamage, fireRateBonus, enemyResist, shreds.join(',')],
  );

  return (
    <div class="dm-calc not-content">
      <div class="dm-calc-grid">
        <section class="dm-panel">
          <h3>Hero</h3>
          <div class="dm-fields">
            <SelectField label="Hero" value={hero.slug} onChange={setSlug} options={heroes.map((h) => ({ value: h.slug, label: h.name }))} />
            <NumberField label={`Boons (max ${hero.maxBoons})`} value={boons} onChange={setBoons} min={0} max={hero.maxBoons} slider />
            <p class="dm-muted" style={{ margin: 0, fontSize: '0.8rem' }}>
              Base: {fmt(hero.weapon.bulletDamage)} dmg × {hero.weapon.pellets} pellet · {fmt(hero.weapon.fireRate)} shots/s · {hero.weapon.clipSize} ammo · +
              {fmt(hero.perBoon.bulletDamage, 'num3')} dmg/boon
            </p>
          </div>
        </section>
        <section class="dm-panel">
          <h3>Items</h3>
          <div class="dm-fields">
            <NumberField label="Weapon damage" percent value={weaponDamage} onChange={setWeaponDamage} min={0} max={3} step={1} />
            <NumberField label="Fire rate" percent value={fireRateBonus} onChange={setFireRate} min={0} max={3} step={1} />
            <NumberField label="Ammo" percent value={ammoBonus} onChange={setAmmo} min={0} max={5} step={5} />
          </div>
        </section>
        <section class="dm-panel">
          <h3>Target</h3>
          <div class="dm-fields">
            <NumberField label="Enemy bullet resist" percent value={enemyResist} onChange={setResist} min={-1} max={0.95} step={1} />
            <PercentList label="Bullet shred sources (stack multiplicatively)" values={shreds} onChange={setShreds} />
            {shreds.length > 1 && (
              <span class="dm-muted" style={{ fontSize: '0.8rem' }}>
                Combined shred: {fmt(stackMultiplicative(shreds), 'pct1')} (simple sum would be {fmt(shreds.reduce((a, b) => a + b, 0), 'pct1')})
              </span>
            )}
          </div>
        </section>
      </div>

      <section class="dm-panel">
        <h3>Result</h3>
        <dl class="dm-results">
          <Stat label="Final DPS" value={r.finalDps} highlight delta={r.finalDps / base.finalDps - 1} hint="vs. same hero/boons without items" />
          <Stat label="DPS before resist" value={r.dps} />
          <Stat label="Damage per bullet" value={r.damagePerBullet} hint="all pellets combined" />
          <Stat label="Bullets per second" value={r.bulletsPerSecond} />
          <Stat label="Magazine" value={r.magazine} format="int" />
          <Stat label="Mag dump time" value={r.magDumpTime} format="sec" />
          <Stat label="Damage per magazine" value={r.finalMagazineDamage} format="int" hint="after resist" />
          <Stat label="Final enemy resist" value={r.finalResist} format="pct1" />
        </dl>
        <Steps>
          <li>
            Bullet damage = {fmt(input.bulletDamage)} + {fmt(input.perBoon, 'num3')} × {input.boons} boons = <b>{fmt(r.totalBulletDamage)}</b>
          </li>
          <li>
            Per bullet = {fmt(r.totalBulletDamage)} × (1 + {fmt(weaponDamage, 'pct')}) × {input.pellets} pellets = <b>{fmt(r.damagePerBullet)}</b>
          </li>
          <li>
            Bullets/s = {fmt(input.fireRate)} × (1 + {fmt(fireRateBonus, 'pct')}) = <b>{fmt(r.bulletsPerSecond)}</b>
          </li>
          <li>
            Shred = 1 − ∏(1 − shredᵢ) = {fmt(r.totalShred, 'pct1')}; final resist = {fmt(enemyResist, 'pct1')} − {fmt(r.totalShred, 'pct1')} ={' '}
            <b>{fmt(r.finalResist, 'pct1')}</b>
          </li>
          <li>
            Final DPS = {fmt(r.damagePerBullet)} × {fmt(r.bulletsPerSecond)} × (1 − {fmt(r.finalResist, 'pct1')}) = <b>{fmt(r.finalDps)}</b>
          </li>
        </Steps>
      </section>

      <section class="dm-panel">
        <h3>What adds the most DPS from here?</h3>
        <table class="dm-mini-table">
          <thead>
            <tr>
              <th>Option</th>
              <th>Final DPS</th>
              <th>Gain</th>
            </tr>
          </thead>
          <tbody>
            {options.map((o) => (
              <tr key={o.label}>
                <td>
                  {o.label} {o.gain === best && best > 0 && <span class="dm-badge">best</span>}
                </td>
                <td>{fmt(o.r.finalDps)}</td>
                <td class={o.gain > 0 ? 'dm-pos' : 'dm-muted'}>+{fmt(o.gain, 'pct1')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <Chart
        title={`${hero.name}: DPS by boons`}
        x={xs}
        series={series}
        xLabel="Boons"
        yLabel="DPS"
        xFormat="int"
        marker={input.boons}
        csvName={`${hero.slug}-dps-by-boons`}
      />
    </div>
  );
}
