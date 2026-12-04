/** Compare up to 8 heroes over boons on any stat. */
import { useMemo } from 'preact/hooks';
import type { HeroLite } from '~/lib/data';
import { heroAtBoons, sustainedDps, range } from '~/lib/formulas';
import { fmt, type Format } from '~/lib/format';
import Chart from '../Chart';
import { NumberField, SelectField, useNumberParam, useStringParam } from './ui';

type Metric = 'dps' | 'sustained' | 'bullet' | 'magazine' | 'health' | 'spirit';
const METRICS: { value: Metric; label: string; format: Format }[] = [
  { value: 'dps', label: 'Gun DPS', format: 'num1' },
  { value: 'sustained', label: 'Gun DPS incl. reload', format: 'num1' },
  { value: 'bullet', label: 'Bullet damage', format: 'num2' },
  { value: 'magazine', label: 'Damage per magazine', format: 'int' },
  { value: 'health', label: 'Max health', format: 'int' },
  { value: 'spirit', label: 'Spirit power from boons', format: 'num1' },
];

function value(h: HeroLite, boons: number, metric: Metric, weaponDamage: number) {
  const s = heroAtBoons(h, boons);
  const wd = 1 + weaponDamage;
  switch (metric) {
    case 'dps':
      return s.dps * wd;
    case 'sustained':
      return sustainedDps({ ...h.weapon, bulletDamage: s.bulletDamage * wd }, h.weapon.reloadTime);
    case 'bullet':
      return s.bulletDamage * wd;
    case 'magazine':
      return s.damagePerMagazine * wd;
    case 'health':
      return s.health;
    case 'spirit':
      return s.spiritPower;
  }
}

export default function CompareCalculator({ heroes }: { heroes: HeroLite[] }) {
  const [list, setList] = useStringParam('heroes', 'victor,paradox,mina');
  const [metric, setMetric] = useStringParam('metric', 'dps') as [Metric, (m: Metric) => void];
  const [boons, setBoons] = useNumberParam('boons', 0);
  const [weaponDamage, setWeaponDamage] = useNumberParam('wd', 0);

  const chosen = list
    .split(',')
    .map((s) => heroes.find((h) => h.slug === s))
    .filter((h): h is HeroLite => !!h);
  const maxBoons = Math.max(...heroes.map((h) => h.maxBoons));
  const m = METRICS.find((x) => x.value === metric) ?? METRICS[0];

  const xs = useMemo(() => range(0, maxBoons), [maxBoons]);
  const series = useMemo(
    () => chosen.map((h) => ({ label: h.name, values: xs.map((b) => (b <= h.maxBoons ? value(h, b, m.value, weaponDamage) : null)) })),
    [list, m.value, weaponDamage, xs],
  );

  const setChosen = (slugs: string[]) => setList(slugs.join(','));
  const rows = chosen
    .map((h) => ({ h, base: value(h, 0, m.value, weaponDamage), now: value(h, boons, m.value, weaponDamage) }))
    .sort((a, b) => b.now - a.now);
  const top = rows[0]?.now ?? 0;

  return (
    <div class="dm-calc not-content">
      <div class="dm-calc-grid">
        <section class="dm-panel">
          <h3>Heroes</h3>
          <div class="dm-row" style={{ marginBottom: '0.5rem' }}>
            {chosen.map((h) => (
              <span class="dm-chip" key={h.slug}>
                {h.name}
                <button type="button" aria-label={`Remove ${h.name}`} onClick={() => setChosen(chosen.filter((x) => x !== h).map((x) => x.slug))}>
                  ✕
                </button>
              </span>
            ))}
          </div>
          {chosen.length < 8 && (
            <select
              class="dm-input"
              value=""
              aria-label="Add hero"
              onChange={(e) => {
                const v = (e.target as HTMLSelectElement).value;
                if (v) setChosen([...chosen.map((x) => x.slug), v]);
              }}
            >
              <option value="">+ add hero…</option>
              {heroes
                .filter((h) => !chosen.includes(h))
                .map((h) => (
                  <option value={h.slug} key={h.slug}>
                    {h.name}
                  </option>
                ))}
            </select>
          )}
        </section>
        <section class="dm-panel">
          <h3>Settings</h3>
          <div class="dm-fields">
            <SelectField label="Stat" value={m.value} onChange={setMetric} options={METRICS} />
            <NumberField label="Boons (table)" value={boons} onChange={setBoons} min={0} max={maxBoons} slider />
            <NumberField label="Weapon damage (all)" percent value={weaponDamage} onChange={setWeaponDamage} min={0} max={3} />
          </div>
        </section>
      </div>

      <Chart title={`${m.label} by boons`} x={xs} series={series} xLabel="Boons" yLabel={m.label} xFormat="int" yFormat={m.format} marker={boons} csvName={`compare-${m.value}`} />

      <section class="dm-panel">
        <h3>
          {m.label} at {boons} boons
        </h3>
        <table class="dm-mini-table">
          <thead>
            <tr>
              <th>Hero</th>
              <th>At 0 boons</th>
              <th>At {boons} boons</th>
              <th>Growth</th>
              <th>vs. best</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ h, base, now }) => (
              <tr key={h.slug}>
                <td>
                  <a href={`/heroes/${h.slug}/`}>{h.name}</a>
                </td>
                <td>{fmt(base, m.format)}</td>
                <td>
                  <b>{fmt(now, m.format)}</b>
                </td>
                <td>{base ? `+${fmt(now / base - 1, 'pct1')}` : '—'}</td>
                <td class={now >= top ? 'dm-pos' : 'dm-neg'}>{now >= top ? 'best' : fmt(now / top - 1, 'pct1')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
