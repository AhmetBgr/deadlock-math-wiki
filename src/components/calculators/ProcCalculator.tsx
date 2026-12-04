/** Proc chance with an internal cooldown: how much fire rate you need to proc on every cooldown. */
import { useMemo } from 'preact/hooks';
import type { HeroLite } from '~/lib/data';
import { procBpsRequired, procsPerSecond, range } from '~/lib/formulas';
import { fmt } from '~/lib/format';
import Chart from '../Chart';
import { NumberField, SelectField, Stat, useNumberParam, useStringParam } from './ui';

export interface ProcPreset {
  name: string;
  chance: number;
  cooldown: number;
}

export default function ProcCalculator({ heroes, presets }: { heroes: HeroLite[]; presets: ProcPreset[] }) {
  const first = presets[0] ?? { name: 'Custom', chance: 0.15, cooldown: 0.2 };
  const [chance, setChance] = useNumberParam('chance', first.chance);
  const [icd, setIcd] = useNumberParam('icd', first.cooldown);
  const preset = presets.find((p) => p.chance === chance && p.cooldown === icd)?.name ?? '';
  const [cdr, setCdr] = useNumberParam('cdr', 0);
  const [slug, setSlug] = useStringParam('hero', 'wraith');
  const [frBonus, setFr] = useNumberParam('fr', 0);
  const hero = heroes.find((h) => h.slug === slug) ?? heroes[0];
  const bps = hero.weapon.fireRate * hero.weapon.pellets * (1 + frBonus);
  const need = procBpsRequired(chance, icd, cdr);
  const pps = procsPerSecond(bps, chance, icd, cdr);
  const cap = 1 / (icd * (1 - cdr));
  const xs = useMemo(() => range(0, 40, 0.5), []);
  const series = useMemo(
    () => [
      { label: 'Procs per second', values: xs.map((b) => procsPerSecond(b, chance, icd, cdr)) },
      { label: 'Cooldown cap', values: xs.map(() => cap), dashed: true },
    ],
    [chance, icd, cdr],
  );
  return (
    <div class="dm-calc not-content">
      <div class="dm-calc-grid">
        <section class="dm-panel">
          <h3>Proc</h3>
          <div class="dm-fields">
            <SelectField
              label="Item"
              value={preset}
              onChange={(name) => {
                const p = presets.find((x) => x.name === name);
                if (p) {
                  setChance(p.chance);
                  setIcd(p.cooldown);
                }
              }}
              options={[{ value: '', label: 'Custom' }, ...presets.map((p) => ({ value: p.name, label: p.name }))]}
            />
            <NumberField label="Proc chance" percent value={chance} onChange={setChance} min={0} max={1} />
            <NumberField label="Internal cooldown (s)" value={icd} onChange={setIcd} min={0} step={0.05} />
            <NumberField label="Cooldown reduction" percent value={cdr} onChange={setCdr} min={0} max={0.9} />
          </div>
        </section>
        <section class="dm-panel">
          <h3>Your gun</h3>
          <div class="dm-fields">
            <SelectField label="Hero" value={hero.slug} onChange={setSlug} options={heroes.map((h) => ({ value: h.slug, label: h.name }))} />
            <NumberField label="Fire rate bonus" percent value={frBonus} onChange={setFr} min={0} max={3} />
            <p style={{ margin: 0 }}>
              Bullets per second: <b>{fmt(bps)}</b> <span class="dm-muted">(pellets count as bullets)</span>
            </p>
          </div>
        </section>
      </div>
      <section class="dm-panel">
        <dl class="dm-results">
          <Stat label="Bullets/s needed to proc on cooldown" value={need} highlight />
          <Stat label="Your procs per second" value={pps} />
          <Stat label="Max procs per second" value={cap} />
          <Stat label="Uptime vs. cap" value={cap ? pps / cap : 0} format="pct" />
        </dl>
      </section>
      <Chart title="Procs per second by fire rate" x={xs} series={series} xLabel="Bullets per second" yLabel="Procs/s" marker={bps} csvName="procs" />
    </div>
  );
}
