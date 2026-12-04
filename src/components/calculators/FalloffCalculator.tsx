/** Damage falloff by distance for up to 4 heroes. */
import { useMemo } from 'preact/hooks';
import type { HeroLite } from '~/lib/data';
import { falloffMultiplier, weaponDps, range } from '~/lib/formulas';
import { fmt } from '~/lib/format';
import Chart from '../Chart';
import { NumberField, SelectField, useNumberParam, useStringParam } from './ui';

export default function FalloffCalculator({ heroes }: { heroes: HeroLite[] }) {
  const [a, setA] = useStringParam('a', 'grey-talon');
  const [b, setB] = useStringParam('b', 'shiv');
  const [mode, setMode] = useStringParam('mode', 'dps') as ['dps' | 'pct', (v: 'dps' | 'pct') => void];
  const [dist, setDist] = useNumberParam('d', 30);
  const chosen = [a, b].map((s) => heroes.find((h) => h.slug === s)).filter((h): h is HeroLite => !!h);
  const xs = useMemo(() => range(0, 70, 1), []);
  const val = (h: HeroLite, d: number) => {
    const m = falloffMultiplier(d, h.weapon.falloffStart, h.weapon.falloffEnd, h.weapon.falloffEndScale);
    return mode === 'pct' ? m : m * weaponDps(h.weapon);
  };
  const series = useMemo(() => chosen.map((h) => ({ label: h.name, values: xs.map((d) => val(h, d)) })), [a, b, mode]);
  const opts = heroes.map((h) => ({ value: h.slug, label: h.name }));
  return (
    <div class="dm-calc not-content">
      <section class="dm-panel">
        <div class="dm-calc-grid">
          <div class="dm-fields">
            <SelectField label="Hero A" value={a} onChange={setA} options={opts} />
            <SelectField label="Hero B" value={b} onChange={setB} options={opts} />
          </div>
          <div class="dm-fields">
            <SelectField label="Show" value={mode} onChange={setMode} options={[{ value: 'dps', label: 'DPS (base)' }, { value: 'pct', label: '% of full damage' }]} />
            <NumberField label="Distance (m)" value={dist} onChange={setDist} min={0} max={70} slider />
          </div>
        </div>
        <table class="dm-mini-table" style={{ marginTop: '0.75rem' }}>
          <thead>
            <tr>
              <th>Hero</th>
              <th>Falloff start</th>
              <th>Falloff end</th>
              <th>Min damage</th>
              <th>At {dist} m</th>
            </tr>
          </thead>
          <tbody>
            {chosen.map((h) => (
              <tr key={h.slug}>
                <td>{h.name}</td>
                <td>{fmt(h.weapon.falloffStart, 'm')}</td>
                <td>{fmt(h.weapon.falloffEnd, 'm')}</td>
                <td>{fmt(h.weapon.falloffEndScale, 'pct')}</td>
                <td>
                  <b>{mode === 'pct' ? fmt(val(h, dist), 'pct') : fmt(val(h, dist), 'num1')}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Chart
        title="Damage by distance"
        x={xs}
        series={series}
        xLabel="Distance (m)"
        yLabel={mode === 'pct' ? '% damage' : 'DPS'}
        xFormat="int"
        yFormat={mode === 'pct' ? 'pct' : 'num1'}
        marker={dist}
        csvName="falloff"
      />
      <p class="dm-muted" style={{ fontSize: '0.8rem', margin: 0 }}>
        Linear interpolation between falloff start and end. The game applies a small bias to the curve, so mid-range values can differ by a few percent.
      </p>
    </div>
  );
}
