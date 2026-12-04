/** Multiplicative stacking explorer (shred, resist items, proc chances). */
import { useMemo } from 'preact/hooks';
import { stackMultiplicative, stackAdditive, range } from '~/lib/formulas';
import { fmt } from '~/lib/format';
import Chart from '../Chart';
import { NumberField, PercentList, Stat, useListParam, useNumberParam } from './ui';

export default function ResistStacking() {
  const [values, setValues] = useListParam('s', [0.15, 0.1, 0.2]);
  const [each, setEach] = useNumberParam('each', 0.15);
  const mult = stackMultiplicative(values);
  const add = stackAdditive(values);
  const xs = useMemo(() => range(0, 10), []);
  const series = useMemo(
    () => [
      { label: 'Multiplicative (real)', values: xs.map((n) => stackMultiplicative(Array(n).fill(each))) },
      { label: 'Additive (naive)', values: xs.map((n) => n * each), dashed: true },
    ],
    [each],
  );
  return (
    <div class="dm-calc not-content">
      <section class="dm-panel">
        <h3>Your sources</h3>
        <PercentList label="Sources" values={values} onChange={setValues} max={12} />
        <dl class="dm-results" style={{ marginTop: '0.75rem' }}>
          <Stat label="Real total" value={mult} format="pct1" highlight />
          <Stat label="Naive sum" value={add} format="pct1" />
          <Stat label="Lost to stacking" value={add - mult} format="pct1" />
        </dl>
      </section>
      <section class="dm-panel">
        <h3>Diminishing returns</h3>
        <NumberField label="Each source" percent value={each} onChange={setEach} min={0} max={1} slider />
        <p class="dm-muted" style={{ margin: '0.5rem 0 0', fontSize: '0.85rem' }}>
          The 1st source adds {fmt(each, 'pct1')}; the 5th adds only {fmt(stackMultiplicative(Array(5).fill(each)) - stackMultiplicative(Array(4).fill(each)), 'pct1')}.
        </p>
      </section>
      <Chart title="Total from N identical sources" x={xs} series={series} xLabel="Number of sources" yLabel="Total" xFormat="int" yFormat="pct" csvName="stacking" />
    </div>
  );
}
