/**
 * Line chart built on uPlot (fast canvas rendering, ~45 KB).
 * - Colors come from theme variables (--dm-chart-*), redrawn when the theme changes.
 * - Hover shows exact values in the legend; click a legend entry to hide/show a series.
 * - Drag to zoom on x, double-click to reset. CSV download button.
 */
import { useEffect, useRef } from 'preact/hooks';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { fmt, type Format } from '~/lib/format';

export interface ChartSeries {
  label: string;
  values: (number | null)[];
  /** Index into the theme's chart palette (defaults to series order) */
  color?: number;
  dashed?: boolean;
}

export interface ChartProps {
  title?: string;
  x: number[];
  series: ChartSeries[];
  xLabel: string;
  yLabel?: string;
  xFormat?: Format;
  yFormat?: Format;
  height?: number;
  /** Mark a vertical line at this x (e.g. the selected boon count) */
  marker?: number;
  csvName?: string;
}

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function palette() {
  const n = Number(cssVar('--dm-chart-count')) || 8;
  return Array.from({ length: n }, (_, i) => cssVar(`--dm-chart-${i + 1}`));
}

export default function Chart(props: ChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const plot = useRef<uPlot | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;

    const build = () => {
      plot.current?.destroy();
      const colors = palette();
      const axis = cssVar('--dm-chart-axis');
      const grid = cssVar('--dm-chart-grid');
      const width = Number(cssVar('--dm-chart-line').replace('px', '')) || 2;
      const height = props.height ?? (Number(cssVar('--dm-chart-height').replace('px', '')) || 320);
      const marker = props.marker;
      const axisCommon = { stroke: axis, grid: { stroke: grid, width: 1 }, ticks: { stroke: grid, width: 1 } };

      const opts: uPlot.Options = {
        width: el.clientWidth || 600,
        height,
        cursor: { drag: { x: true, y: false }, focus: { prox: 24 } },
        focus: { alpha: 0.35 },
        legend: { live: true },
        scales: { x: { time: false } },
        axes: [
          { ...axisCommon, label: props.xLabel, values: (_u, v) => v.map((x) => fmt(x, props.xFormat ?? 'num1')) },
          {
            ...axisCommon,
            label: props.yLabel,
            size: 60,
            values: (_u, v) => v.map((y) => fmt(y, props.yFormat ?? 'num1')),
          },
        ],
        series: [
          { label: props.xLabel, value: (_u, v) => (v == null ? '—' : fmt(v, props.xFormat ?? 'num2')) },
          ...props.series.map((s, i) => ({
            label: s.label,
            stroke: colors[(s.color ?? i) % colors.length],
            width,
            dash: s.dashed ? [6, 4] : undefined,
            points: { show: props.x.length <= 40, size: 4 },
            value: (_u: uPlot, v: number | null) => (v == null ? '—' : fmt(v, props.yFormat ?? 'num2')),
          })),
        ],
        hooks:
          marker === undefined
            ? {}
            : {
                draw: [
                  (u: uPlot) => {
                    const cx = u.valToPos(marker, 'x', true);
                    const ctx = u.ctx;
                    ctx.save();
                    ctx.strokeStyle = cssVar('--dm-accent');
                    ctx.setLineDash([4, 4]);
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(cx, u.bbox.top);
                    ctx.lineTo(cx, u.bbox.top + u.bbox.height);
                    ctx.stroke();
                    ctx.restore();
                  },
                ],
              },
      };
      plot.current = new uPlot(opts, [props.x, ...props.series.map((s) => s.values)] as uPlot.AlignedData, el);
    };

    build();
    const ro = new ResizeObserver(() => {
      if (plot.current && el.clientWidth) plot.current.setSize({ width: el.clientWidth, height: plot.current.height });
    });
    ro.observe(el);
    const mo = new MutationObserver(build);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      ro.disconnect();
      mo.disconnect();
      plot.current?.destroy();
      plot.current = null;
    };
  }, [props.x, props.series, props.marker, props.xLabel, props.yLabel, props.height]);

  const downloadCsv = () => {
    const head = [props.xLabel, ...props.series.map((s) => s.label)];
    const lines = [head.join(',')];
    props.x.forEach((x, i) => lines.push([x, ...props.series.map((s) => s.values[i] ?? '')].join(',')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    a.download = `${props.csvName ?? 'chart'}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <figure class="dm-chart not-content" style={{ margin: 0 }}>
      <div class="dm-chart-head">
        <strong>{props.title ?? ''}</strong>
        <span class="dm-row">
          <span class="dm-muted" style={{ fontSize: '0.75rem' }}>
            drag = zoom · double-click = reset · click legend = hide
          </span>
          <button type="button" class="dm-btn" onClick={downloadCsv}>
            CSV ↓
          </button>
        </span>
      </div>
      <div class="dm-chart-body" ref={box} style={{ minHeight: `${props.height ?? 320}px` }} />
    </figure>
  );
}
