/** Spirit damage calculator, with abilities filled from game data. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { HeroLite } from '~/lib/data';
import { spiritCalc, dotDuration, dotTotal, range, type SpiritAbilityInput } from '~/lib/formulas';
import { fmt } from '~/lib/format';
import Chart from '../Chart';
import { NumberField, PercentList, SelectField, Stat, Steps, useListParam, useNumberParam, useStringParam } from './ui';

interface Row extends SpiritAbilityInput {
  name: string;
  kind: string;
  on: boolean;
}

function rowsFor(h: HeroLite): Row[] {
  const rows: Row[] = [];
  for (const a of h.abilities) {
    for (const d of a.damage) {
      rows.push({
        name: a.damage.length > 1 ? `${a.name} — ${d.label}` : a.name,
        kind: d.kind,
        base: d.base,
        scaling: d.scaling,
        on: d.kind === 'damage',
      });
    }
  }
  return rows;
}

export default function SpiritCalculator({ heroes, defaultHero = 'kelvin' }: { heroes: HeroLite[]; defaultHero?: string }) {
  const [slug, setSlug] = useStringParam('hero', defaultHero);
  const hero = heroes.find((h) => h.slug === slug) ?? heroes[0];
  const [boons, setBoons] = useNumberParam('boons', 0);
  const [itemSpirit, setItemSpirit] = useNumberParam('sp', 0);
  const [enemyResist, setResist] = useNumberParam('res', 0);
  const [shreds, setShreds] = useListParam('shred', []);
  const [amp, setAmp] = useNumberParam('amp', 0);
  const [rows, setRows] = useState<Row[]>(() => rowsFor(hero));
  useEffect(() => setRows(rowsFor(hero)), [hero.slug]);

  // DoT helper
  const [dotDps, setDotDps] = useState(0);
  const [dotBase, setDotBase] = useState(3);
  const [dotBonus, setDotBonus] = useState(0);
  const [dotAdded, setDotAdded] = useState(0);

  const spirit = hero.perBoon.spiritPower * Math.min(boons, hero.maxBoons) + itemSpirit;
  const active = rows.filter((r) => r.on);
  const r = spiritCalc({ abilities: active, spirit, enemyResist, shreds, amp });

  const update = (i: number, patch: Partial<Row>) => setRows(rows.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  const xs = useMemo(() => range(0, 300, 5), []);
  const series = useMemo(
    () => [
      { label: 'Combo damage (after resist)', values: xs.map((s) => spiritCalc({ abilities: active, spirit: s, enemyResist, shreds, amp }).totalFinal) },
      { label: 'Combo damage (raw)', values: xs.map((s) => spiritCalc({ abilities: active, spirit: s, enemyResist: 0, shreds: [], amp: 0 }).totalFinal), dashed: true },
    ],
    [xs, JSON.stringify(active), enemyResist, shreds.join(','), amp],
  );

  const duration = dotDuration(dotBase, dotBonus, dotAdded);
  const dotDpsFinal = dotDps * r.multiplier;

  return (
    <div class="dm-calc not-content">
      <div class="dm-calc-grid">
        <section class="dm-panel">
          <h3>Spirit power</h3>
          <div class="dm-fields">
            <SelectField label="Hero" value={hero.slug} onChange={setSlug} options={heroes.map((h) => ({ value: h.slug, label: h.name }))} />
            <NumberField label={`Boons (+${fmt(hero.perBoon.spiritPower)} spirit each)`} value={boons} onChange={setBoons} min={0} max={hero.maxBoons} slider />
            <NumberField label="Spirit from items" value={itemSpirit} onChange={setItemSpirit} min={0} max={400} step={1} />
            <p style={{ margin: 0 }}>
              Total spirit power: <b>{fmt(spirit, 'num1')}</b>
            </p>
          </div>
        </section>
        <section class="dm-panel">
          <h3>Target &amp; amplification</h3>
          <div class="dm-fields">
            <NumberField label="Enemy spirit resist" percent value={enemyResist} onChange={setResist} min={-1} max={0.95} />
            <PercentList label="Spirit shred sources (stack multiplicatively)" values={shreds} onChange={setShreds} />
            <NumberField label="Spirit amp" percent value={amp} onChange={setAmp} min={0} max={3} />
          </div>
        </section>
      </div>

      <section class="dm-panel">
        <h3>Abilities</h3>
        <table class="dm-mini-table">
          <thead>
            <tr>
              <th>Use</th>
              <th style={{ textAlign: 'left' }}>Ability</th>
              <th>Base</th>
              <th>Spirit ×</th>
              <th>Raw</th>
              <th>Final</th>
              <th title="Final damage per 1 extra spirit power">Per spirit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const res = spiritCalc({ abilities: [row], spirit, enemyResist, shreds, amp }).abilities[0];
              return (
                <tr key={i} class={row.on ? '' : 'dm-muted'}>
                  <td>
                    <input type="checkbox" checked={row.on} onChange={() => update(i, { on: !row.on })} aria-label={`Include ${row.name}`} />
                  </td>
                  <td style={{ textAlign: 'left' }}>
                    {row.name} {row.kind === 'dps' && <span class="dm-badge">per second</span>}
                  </td>
                  <td>
                    <input type="number" value={row.base} onInput={(e) => update(i, { base: Number((e.target as HTMLInputElement).value) || 0 })} />
                  </td>
                  <td>
                    <input type="number" step={0.05} value={row.scaling} onInput={(e) => update(i, { scaling: Number((e.target as HTMLInputElement).value) || 0 })} />
                  </td>
                  <td>{fmt(res.raw, 'num1')}</td>
                  <td>
                    <b>{fmt(res.final, 'num1')}</b>
                  </td>
                  <td>{fmt(res.perSpirit, 'num3')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div class="dm-row" style={{ marginTop: '0.5rem' }}>
          <button type="button" class="dm-btn" onClick={() => setRows([...rows, { name: 'Custom', kind: 'damage', base: 100, scaling: 1, on: true }])}>
            + custom row
          </button>
          <button type="button" class="dm-btn" onClick={() => setRows(rowsFor(hero))}>
            Reset to game values
          </button>
        </div>
      </section>

      <section class="dm-panel">
        <h3>Result (checked rows)</h3>
        <dl class="dm-results">
          <Stat label="Total damage" value={r.totalFinal} highlight />
          <Stat label="Total raw" value={r.totalRaw} />
          <Stat label="Damage per spirit" value={r.totalPerSpirit} format="num3" hint="how much the combo gains per +1 spirit power" />
          <Stat label="Final resist" value={r.finalResist} format="pct1" />
          <Stat label="Damage multiplier" value={r.multiplier} format="num3" />
        </dl>
        <Steps>
          <li>Raw = base + spirit scaling × spirit power ({fmt(spirit, 'num1')})</li>
          <li>
            Shred = 1 − ∏(1 − shredᵢ) = {fmt(r.totalShred, 'pct1')}; final resist = {fmt(enemyResist, 'pct1')} − {fmt(r.totalShred, 'pct1')} ={' '}
            {fmt(r.finalResist, 'pct1')}
          </li>
          <li>
            Final = raw × (1 + amp {fmt(amp, 'pct')}) × (1 − final resist) = raw × <b>{fmt(r.multiplier, 'num3')}</b>
          </li>
        </Steps>
      </section>

      <section class="dm-panel">
        <h3>DoT (damage over time)</h3>
        <div class="dm-calc-grid">
          <div class="dm-fields">
            <NumberField label="Damage per second (raw)" value={dotDps} onChange={setDotDps} min={0} step={1} />
            <NumberField label="Base duration (s)" value={dotBase} onChange={setDotBase} min={0} step={0.5} />
            <NumberField label="Ability duration bonus" percent value={dotBonus} onChange={setDotBonus} min={0} max={2} />
            <NumberField label="Added duration (s)" value={dotAdded} onChange={setDotAdded} min={0} step={0.5} />
          </div>
          <dl class="dm-results">
            <Stat label="Total duration" value={duration} format="sec" />
            <Stat label="DPS after resist" value={dotDpsFinal} />
            <Stat label="Total DoT damage" value={dotTotal(dotDpsFinal, duration)} highlight />
          </dl>
        </div>
      </section>

      <Chart title="Combo damage by spirit power" x={xs} series={series} xLabel="Spirit power" yLabel="Damage" xFormat="int" marker={spirit} csvName={`${hero.slug}-spirit-combo`} />
    </div>
  );
}
