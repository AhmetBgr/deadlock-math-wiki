/**
 * Progressive enhancement for <DataTable>: sort, filter, column toggles, CSV, URL state.
 * Plain DOM code (~2 KB) — no framework needed.
 */
type Dir = 'asc' | 'desc';

function setParam(id: string, key: string, value: string) {
  const url = new URL(location.href);
  const name = `${id}.${key}`;
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  history.replaceState(history.state, '', url);
}
const getParam = (id: string, key: string) => new URL(location.href).searchParams.get(`${id}.${key}`) ?? '';

function enhance(root: HTMLElement) {
  if (root.dataset.ready) return;
  root.dataset.ready = '1';
  const id = root.dataset.dmTable!;
  const table = root.querySelector('table')!;
  const tbody = table.tBodies[0];
  const heads = [...table.querySelectorAll<HTMLTableCellElement>('thead th[data-key]')];
  const groupHeads = [...table.querySelectorAll<HTMLTableCellElement>('th[data-group-head]')];
  const search = root.querySelector<HTMLInputElement>('[data-dm-search]');
  const boxes = [...root.querySelectorAll<HTMLInputElement>('[data-dm-col]')];
  const count = root.querySelector<HTMLElement>('[data-dm-count]');
  const rows = [...tbody.rows];
  const original = rows.slice();
  const defaultHidden = boxes.filter((b) => !b.checked).map((b) => b.value);

  /* ----- sorting ----- */
  let sortKey = '';
  let sortDir: Dir = 'desc';
  function sortBy(key: string, dir: Dir, save = true) {
    sortKey = key;
    sortDir = dir;
    const col = heads.findIndex((h) => h.dataset.key === key);
    heads.forEach((h, i) => h.setAttribute('aria-sort', i === col ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'));
    const list = col < 0 ? original.slice() : rows.slice().sort((a, b) => compare(a.cells[col].dataset.v!, b.cells[col].dataset.v!, dir));
    tbody.append(...list);
    paintDeviation();
    if (save) setParam(id, 'sort', col < 0 ? '' : `${key}:${dir}`);
  }
  function compare(a: string, b: string, dir: Dir) {
    const na = parseFloat(a);
    const nb = parseFloat(b);
    const numeric = !Number.isNaN(na) && !Number.isNaN(nb) && /^-?[\d.e+-]+$/i.test(a) && /^-?[\d.e+-]+$/i.test(b);
    const r = numeric ? na - nb : a.localeCompare(b);
    return dir === 'asc' ? r : -r;
  }
  heads.forEach((h) =>
    h.addEventListener('click', () => {
      const key = h.dataset.key!;
      // first click on a number column sorts high→low, text columns A→Z
      const isText = Number.isNaN(parseFloat(rows[0]?.cells[Number(h.dataset.col)]?.dataset.v ?? ''));
      const first: Dir = isText ? 'asc' : 'desc';
      sortBy(key, sortKey === key ? (sortDir === first ? (first === 'asc' ? 'desc' : 'asc') : first) : first);
    }),
  );

  /* ----- filtering ----- */
  function filter(q: string, save = true) {
    const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const r of rows) {
      const text = r.textContent!.toLowerCase();
      const show = terms.every((t) => text.includes(t));
      r.hidden = !show;
      if (show) visible++;
    }
    if (count) count.textContent = `${visible} / ${rows.length} rows`;
    paintDeviation();
    if (save) setParam(id, 'q', q.trim());
  }
  search?.addEventListener('input', () => filter(search.value));

  /* ----- column visibility ----- */
  function applyColumns(save = true) {
    const hidden = new Set(boxes.filter((b) => !b.checked).map((b) => b.value));
    heads.forEach((h) => {
      const col = h.dataset.col!;
      const hide = hidden.has(h.dataset.key!);
      h.hidden = hide;
      table.querySelectorAll<HTMLElement>(`td[data-col="${col}"]`).forEach((td) => (td.hidden = hide));
    });
    // each group header covers a fixed run of columns (data-span); shrink it to the visible ones
    let i = 0;
    for (const g of groupHeads) {
      const n = Number(g.dataset.span);
      const span = heads.slice(i, i + n).filter((h) => !h.hidden).length;
      i += n;
      g.hidden = span === 0;
      g.colSpan = Math.max(1, span);
    }
    syncGroupButtons();
    if (save) {
      const changed = boxes.filter((b) => b.checked === defaultHidden.includes(b.value));
      setParam(id, 'cols', changed.map((b) => (b.checked ? '+' : '-') + b.value).join(','));
    }
  }
  boxes.forEach((b) => b.addEventListener('change', () => applyColumns()));

  /* ----- group toggle buttons (Weapon, Vitality…) with per-group column menus ----- */
  const groupBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-dm-group-btn]')];
  const inGroup = (g: string) => boxes.filter((b) => b.dataset.group === g);
  groupBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const list = inGroup(btn.dataset.dmGroupBtn!);
      if (list.some((b) => b.checked)) list.forEach((b) => (b.checked = false));
      else {
        // turning a group back on restores its default columns (or all of them if none are on by default)
        const defaults = list.filter((b) => !defaultHidden.includes(b.value));
        (defaults.length ? defaults : list).forEach((b) => (b.checked = true));
      }
      applyColumns();
    }),
  );
  function syncGroupButtons() {
    for (const btn of groupBtns) {
      const list = inGroup(btn.dataset.dmGroupBtn!);
      const on = list.filter((b) => b.checked).length;
      btn.setAttribute('aria-pressed', String(on > 0));
      const count = root.querySelector<HTMLElement>(`[data-dm-group-count="${btn.dataset.dmGroupBtn}"]`);
      if (count) count.textContent = `${on}/${list.length}`;
    }
  }
  // only one column menu open at a time; close on outside click or Escape
  const menus = [...root.querySelectorAll<HTMLDetailsElement>('details.dm-cols')];
  menus.forEach((d) => d.addEventListener('toggle', () => d.open && menus.forEach((o) => o !== d && (o.open = false))));
  document.addEventListener('click', (e) => menus.forEach((d) => d.open && !d.contains(e.target as Node) && (d.open = false)));
  root.addEventListener('keydown', (e) => e.key === 'Escape' && menus.forEach((d) => (d.open = false)));

  /* ----- color the sorted column by distance from its average (optional, remembered per browser) ----- */
  const colorBtn = root.querySelector<HTMLButtonElement>('[data-dm-color]');
  const COLOR_KEY = 'dm-table-color';
  let colorOn = localStorage.getItem(COLOR_KEY) === '1';
  let painted: HTMLTableCellElement[] = [];
  function paintDeviation() {
    painted.forEach((td) => {
      td.classList.remove('dm-dev', 'dm-dev-pos', 'dm-dev-neg');
      td.style.removeProperty('--a');
    });
    painted = [];
    colorBtn?.setAttribute('aria-pressed', String(colorOn));
    if (!colorOn || !sortKey) return;
    const head = heads.find((h) => h.dataset.key === sortKey);
    if (!head) return;
    const col = Number(head.dataset.col);
    const lowIsBetter = head.dataset.better === 'low';
    const cells = rows.filter((r) => !r.hidden).map((r) => r.cells[col]);
    const nums = cells.map((td) => (/^-?[\d.e+-]+$/i.test(td.dataset.v ?? '') ? parseFloat(td.dataset.v!) : NaN));
    const valid = nums.filter((n) => Number.isFinite(n));
    if (valid.length < 2) return;
    const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
    const spread = Math.max(...valid.map((n) => Math.abs(n - mean))) || 1;
    cells.forEach((td, i) => {
      const n = nums[i];
      if (!Number.isFinite(n)) return;
      let t = (n - mean) / spread;
      if (lowIsBetter) t = -t;
      td.classList.add('dm-dev', t >= 0 ? 'dm-dev-pos' : 'dm-dev-neg');
      td.style.setProperty('--a', Math.abs(t).toFixed(3));
      painted.push(td);
    });
  }
  colorBtn?.addEventListener('click', () => {
    colorOn = !colorOn;
    localStorage.setItem(COLOR_KEY, colorOn ? '1' : '0');
    // keep every table on the page in sync
    document.dispatchEvent(new CustomEvent('dm-table-color'));
  });
  document.addEventListener('dm-table-color', () => {
    colorOn = localStorage.getItem(COLOR_KEY) === '1';
    paintDeviation();
  });

  /* ----- expand: hide the side panels so the page content (and the table) uses the full width ----- */
  const fullBtn = root.querySelector<HTMLButtonElement>('[data-dm-full]');
  const html = document.documentElement;
  const syncExpand = () => {
    const on = html.classList.contains('dm-expanded');
    fullBtn?.setAttribute('aria-pressed', String(on));
    if (fullBtn) fullBtn.textContent = on ? '⇤ Show side panels' : '⇔ Expand';
  };
  fullBtn?.addEventListener('click', () => {
    html.classList.toggle('dm-expanded');
    document.dispatchEvent(new CustomEvent('dm-expand'));
  });
  document.addEventListener('dm-expand', syncExpand);
  syncExpand();

  /* ----- CSV ----- */
  root.querySelector('[data-dm-csv]')?.addEventListener('click', () => {
    const vis = heads.filter((h) => !h.hidden);
    const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    const lines = [vis.map((h) => esc(h.textContent!.trim())).join(',')];
    for (const r of rows) {
      if (r.hidden) continue;
      lines.push(vis.map((h) => esc(r.cells[Number(h.dataset.col)].dataset.v ?? '')).join(','));
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    a.download = `${id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  /* ----- reset ----- */
  root.querySelector('[data-dm-reset]')?.addEventListener('click', () => {
    if (search) search.value = '';
    filter('');
    boxes.forEach((b) => (b.checked = !defaultHidden.includes(b.value)));
    applyColumns();
    const [k, d] = (root.dataset.defaultSort ?? '').split(':');
    sortBy(k ?? '', (d as Dir) || 'desc');
    setParam(id, 'sort', '');
  });

  /* ----- restore state from URL ----- */
  const cols = getParam(id, 'cols');
  if (cols)
    for (const part of cols.split(',')) {
      const box = boxes.find((b) => b.value === part.replace(/^[+-]/, ''));
      if (box) box.checked = !part.startsWith('-');
    }
  applyColumns(false);
  const q = getParam(id, 'q');
  if (search && q) search.value = q;
  filter(q, false);
  const [k, d] = (getParam(id, 'sort') || root.dataset.defaultSort || '').split(':');
  if (k) sortBy(k, (d as Dir) || 'desc', false);
}

export function enhanceTables() {
  document.querySelectorAll<HTMLElement>('[data-dm-table]').forEach(enhance);
}
