/** Shared calculator building blocks. */
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { fmt, type Format } from '~/lib/format';

/* ---------- URL state: every input is kept in the query string so a link reproduces the result ---------- */
let pending: Record<string, string | null> = {};
let timer: number | undefined;
function writeParam(key: string, value: string | null) {
  pending[key] = value;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const url = new URL(location.href);
    for (const [k, v] of Object.entries(pending)) v === null ? url.searchParams.delete(k) : url.searchParams.set(k, v);
    pending = {};
    history.replaceState(history.state, '', url);
  }, 250);
}
function readParam(key: string): string | null {
  return typeof location === 'undefined' ? null : new URL(location.href).searchParams.get(key);
}

/** Number state mirrored to ?key=value (default values are left out of the URL). */
export function useNumberParam(key: string, initial: number): [number, (v: number) => void] {
  const [v, setV] = useState(initial);
  useEffect(() => {
    const p = readParam(key);
    if (p !== null && p !== '' && Number.isFinite(Number(p))) setV(Number(p));
  }, []);
  const set = (n: number) => {
    setV(n);
    writeParam(key, n === initial ? null : String(n));
  };
  return [v, set];
}

/** String state mirrored to ?key=value. */
export function useStringParam(key: string, initial: string): [string, (v: string) => void] {
  const [v, setV] = useState(initial);
  useEffect(() => {
    const p = readParam(key);
    if (p !== null && p !== '') setV(p);
  }, []);
  const set = (s: string) => {
    setV(s);
    writeParam(key, s === initial ? null : s);
  };
  return [v, set];
}

/** List of numbers mirrored to ?key=a,b,c. */
export function useListParam(key: string, initial: number[]): [number[], (v: number[]) => void] {
  const [v, setV] = useState(initial);
  useEffect(() => {
    const p = readParam(key);
    if (p) setV(p.split(',').map(Number).filter((n) => Number.isFinite(n)));
  }, []);
  const set = (list: number[]) => {
    setV(list);
    writeParam(key, list.join(',') === initial.join(',') ? null : list.join(','));
  };
  return [v, set];
}

/* ---------- Fields ---------- */
interface NumberFieldProps {
  label: ComponentChildren;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Show a slider under the input */
  slider?: boolean;
  /** Value is a fraction, shown and typed as a percentage */
  percent?: boolean;
  hint?: string;
}

export function NumberField({ label, value, onChange, min, max, step = 1, slider, percent, hint }: NumberFieldProps) {
  const shown = percent ? round(value * 100) : value;
  const set = (raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    onChange(percent ? n / 100 : n);
  };
  return (
    <label class="dm-field" title={hint}>
      <span>
        {label}
        {percent && <small> %</small>}
      </span>
      <input
        type="number"
        inputMode="decimal"
        value={shown}
        min={percent && min !== undefined ? min * 100 : min}
        max={percent && max !== undefined ? max * 100 : max}
        step={step}
        onInput={(e) => set((e.target as HTMLInputElement).value)}
      />
      {slider && (
        <input
          type="range"
          value={shown}
          min={percent && min !== undefined ? min * 100 : min}
          max={percent && max !== undefined ? max * 100 : max}
          step={step}
          aria-label={typeof label === 'string' ? label : undefined}
          onInput={(e) => set((e.target as HTMLInputElement).value)}
        />
      )}
    </label>
  );
}
const round = (n: number) => Math.round(n * 1e6) / 1e6;

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: ComponentChildren;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <label class="dm-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange((e.target as HTMLSelectElement).value as T)}>
        {options.map((o) => (
          <option value={o.value} key={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Editable list of percentages (shred sources, resist items…). */
export function PercentList({
  label,
  values,
  onChange,
  max = 10,
}: {
  label: string;
  values: number[];
  onChange: (v: number[]) => void;
  max?: number;
}) {
  return (
    <div class="dm-fields">
      <span style={{ fontSize: '0.875rem' }}>{label}</span>
      <div class="dm-row">
        {values.map((v, i) => (
          <span class="dm-chip" key={i}>
            <input
              type="number"
              value={round(v * 100)}
              step={1}
              style={{ width: '4.2rem', padding: '0.15rem 0.3rem' }}
              aria-label={`${label} ${i + 1} (%)`}
              onInput={(e) => {
                const n = Number((e.target as HTMLInputElement).value);
                if (!Number.isFinite(n)) return;
                const next = values.slice();
                next[i] = n / 100;
                onChange(next);
              }}
            />
            %
            <button type="button" aria-label="Remove" onClick={() => onChange(values.filter((_, j) => j !== i))}>
              ✕
            </button>
          </span>
        ))}
        {values.length < max && (
          <button type="button" class="dm-btn" onClick={() => onChange([...values, 0.1])}>
            + add
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Results ---------- */
export function Stat({
  label,
  value,
  format = 'num2',
  highlight,
  delta,
  hint,
}: {
  label: string;
  value: number;
  format?: Format;
  highlight?: boolean;
  /** Relative change vs. a baseline, shown under the value */
  delta?: number;
  hint?: string;
}) {
  return (
    <div class={`dm-stat${highlight ? ' dm-key' : ''}`} title={hint}>
      <dt>{label}</dt>
      <dd>
        {fmt(value, format)}{' '}
        {delta !== undefined && Number.isFinite(delta) && Math.abs(delta) > 1e-9 && (
          <span class={`dm-delta ${delta > 0 ? 'dm-pos' : 'dm-neg'}`}>
            {delta > 0 ? '+' : ''}
            {fmt(delta, 'pct1')}
          </span>
        )}
      </dd>
    </div>
  );
}

export function Steps({ children }: { children: ComponentChildren }) {
  return (
    <details class="dm-steps">
      <summary>How is this calculated?</summary>
      <ol>{children}</ol>
    </details>
  );
}
