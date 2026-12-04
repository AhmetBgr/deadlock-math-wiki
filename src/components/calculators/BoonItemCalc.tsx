/** Items whose values grow with boons: base + perBoon × boons. Values come from the game data. */
import { useMemo } from 'preact/hooks';
import { boonItemValue, range } from '~/lib/formulas';
import { fmt } from '~/lib/format';
import Chart from '../Chart';
import { NumberField, useNumberParam, useStringParam } from './ui';

export interface BoonEntry {
  id: string;
  item: string;
  label: string;
  base: number;
  perBoon: number;
  postfix: string;
}

export default function BoonItemCalc({ entries, maxBoons = 35 }: { entries: BoonEntry[]; maxBoons?: number }) {
  const [boons, setBoons] = useNumberParam('boons', 10);
  const [picked, setPicked] = useStringParam('show', entries.slice(0, 3).map((e) => e.id).join(','));
  const shown = picked.split(',').filter((id) => entries.some((e) => e.id === id));
  const toggle = (id: string) => setPicked((shown.includes(id) ? shown.filter((x) => x !== id) : [...shown, id]).join(','));

  const xs = useMemo(() => range(0, maxBoons), [maxBoons]);
  const series = useMemo(
    () =>
      entries
        .filter((e) => shown.includes(e.id))
        .map((e) => ({ label: `${e.item}: ${e.label}`, values: xs.map((b) => boonItemValue(e.base, e.perBoon, b)) })),
    [picked, xs],
  );

  return (
    <div class="dm-calc not-content">
      <section class="dm-panel">
        <NumberField label="Boons" value={boons} onChange={setBoons} min={0} max={maxBoons} slider />
        <table class="dm-mini-table" style={{ marginTop: '0.75rem' }}>
          <thead>
            <tr>
              <th>Chart</th>
              <th style={{ textAlign: 'left' }}>Item · value</th>
              <th>Base</th>
              <th>Per boon</th>
              <th>At {boons} boons</th>
              <th>Growth</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => {
              const v = boonItemValue(e.base, e.perBoon, boons);
              return (
                <tr key={e.id}>
                  <td>
                    <input type="checkbox" checked={shown.includes(e.id)} onChange={() => toggle(e.id)} aria-label={`Show ${e.item} on chart`} />
                  </td>
                  <td style={{ textAlign: 'left' }}>
                    <b>{e.item}</b> <span class="dm-muted">{e.label}</span>
                  </td>
                  <td>
                    {fmt(e.base)}
                    {e.postfix}
                  </td>
                  <td>+{fmt(e.perBoon, 'num3')}</td>
                  <td>
                    <b>
                      {fmt(v, 'num1')}
                      {e.postfix}
                    </b>
                  </td>
                  <td class="dm-pos">{e.base ? `+${fmt(v / e.base - 1, 'pct')}` : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <Chart title="Item values by boons" x={xs} series={series} xLabel="Boons" yLabel="Value" xFormat="int" marker={boons} csvName="boon-items" />
    </div>
  );
}
