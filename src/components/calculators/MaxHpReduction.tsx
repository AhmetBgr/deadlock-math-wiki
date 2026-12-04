/** Max-HP reduction (Mirage beetles, Siphon…): what % of max HP it removes and how much it amplifies damage. */
import { useMemo } from 'preact/hooks';
import { maxHpReductionFraction, maxHpReductionAmp, range } from '~/lib/formulas';
import Chart from '../Chart';
import { NumberField, Stat, useNumberParam } from './ui';

export default function MaxHpReduction() {
  const [reduction, setReduction] = useNumberParam('r', 100);
  const [maxHp, setMaxHp] = useNumberParam('hp', 1000);
  const f = maxHpReductionFraction(reduction, maxHp);
  const xs = useMemo(() => range(500, 4000, 50), []);
  const series = useMemo(
    () => [
      { label: '% of max HP removed', values: xs.map((hp) => maxHpReductionFraction(reduction, hp)) },
      { label: 'Damage amplification', values: xs.map((hp) => maxHpReductionAmp(maxHpReductionFraction(reduction, hp))), dashed: true },
    ],
    [reduction],
  );
  return (
    <div class="dm-calc not-content">
      <section class="dm-panel">
        <div class="dm-calc-grid">
          <div class="dm-fields">
            <NumberField label="Max HP reduction" value={reduction} onChange={setReduction} min={0} step={10} />
            <NumberField label="Target max HP" value={maxHp} onChange={setMaxHp} min={1} step={50} slider max={4000} />
          </div>
          <dl class="dm-results">
            <Stat label="% of max HP removed" value={f} format="pct1" highlight />
            <Stat label="Effective damage amp" value={maxHpReductionAmp(f)} format="pct1" />
            <Stat label="Target HP after" value={maxHp - reduction} format="int" />
          </dl>
        </div>
      </section>
      <Chart title="Same reduction against tankier targets" x={xs} series={series} xLabel="Target max HP" yLabel="%" xFormat="int" yFormat="pct" marker={maxHp} csvName="max-hp-reduction" />
    </div>
  );
}
