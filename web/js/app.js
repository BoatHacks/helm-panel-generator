// SPDX-License-Identifier: Apache-2.0
// helm-panel-generator editor: state, history, forms and files. Everything stays in this browser.
import {
  SPEC, KNOB_SIZES, CABLE_AT, BUTTON_D, deviceOf, deviceSize, tileOpening, defaultLayout, defaultBox, clone, validate, toJSON, toFileObject, parseLayout,
  panelSize, framePieces, frameScrews, boxSizes, railPlace, partsList, partsText, canPlace, fmt, MAX_GRID,
} from './model.js';
import { drillingTemplate } from './template.js';
import { createEditor, paletteIcon } from './editor.js';
import { boxView } from './boxview.js';
import { encodeLayout, decodeLayout, slug, parseNumber } from './util.js';

const $ = (id) => document.getElementById(id);
const STORE = 'hpg.layout', MODE = 'hpg.mode';

const state = {
  layout: null, sel: null, placing: null, issues: [],
  show: { screws: true, pins: true }, view: '2d', blank: [1, 1],
};
const undo = [], redo = [];
let preview = null, previewLoading = null;

// ---------- start ----------

function loadInitial() {
  const fromHash = decodeLayout(location.hash);
  if (fromHash) {
    const p = parseLayout(fromHash);
    if (p.layout && shapeOk(p.layout)) { history.replaceState(null, '', location.pathname + location.search); return p.layout; }
    toast('The link did not hold a layout this editor can read.');
  }
  try {
    const s = localStorage.getItem(STORE);
    if (s) { const p = parseLayout(s); if (p.layout && shapeOk(p.layout)) return p.layout; }
  } catch (e) { /* storage blocked */ }
  return defaultLayout();
}

/** Enough shape for the editor to draw; everything else is reported by validate(). */
function shapeOk(l) {
  return Array.isArray(l.grid) && l.grid.length === 2 && l.grid.every((v) => Number.isInteger(v) && v >= 1 && v <= MAX_GRID)
    && Array.isArray(l.elements) && Array.isArray(l.bed);
}

// ---------- changes ----------

function commit(next, keepSel) {
  undo.push(JSON.stringify(state.layout));
  if (undo.length > 200) undo.shift();
  redo.length = 0;
  state.layout = next;
  if (!keepSel && state.sel !== null && !next.elements[state.sel]) state.sel = null;
  save();
  render();
}

function change(fn, keepSel) {
  const next = clone(state.layout);
  fn(next);
  commit(next, keepSel !== false);
}

function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state.layout)); } catch (e) { /* storage blocked */ }
}

function stepHistory(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(state.layout));
  state.layout = JSON.parse(from.pop());
  if (state.sel !== null && !state.layout.elements[state.sel]) state.sel = null;
  save();
  render();
}

// ---------- editor ----------

const editor = createEditor($('editor'), {
  onPlace(at) {
    const p = state.placing;
    change((l) => {
      const e = { type: p.type, at, size: p.size.slice() };
      if (p.kind) e.kind = p.kind;
      if (p.d) e.d = p.d;
      l.elements.push(e);
      state.sel = l.elements.length - 1;
    });
  },
  onSelect(i) { state.sel = i; render(); },
  onMove(i, at) { change((l) => { l.elements[i].at = at; }); },
  onRemove(i) { removeElement(i); },
  onCancelPlace() { setPlacing(null); },
});

function removeElement(i) {
  state.sel = null;
  change((l) => { l.elements.splice(i, 1); });
}

// ---------- palette ----------

const PALETTE = [
  ...KNOB_SIZES.map((s) => ({ type: 'knob', size: s, name: `Knob ${s[0]}x${s[1]}` })),
  { type: 'blank', size: null, name: 'Blank' },
  { type: 'switch', kind: 'toggle', size: [1, 1], name: 'Toggle' },
  { type: 'switch', kind: 'button', d: 16, size: [2, 1], name: 'Button' },
  { type: 'socket', kind: 'usb', size: [2, 2], name: 'USB' },
  { type: 'socket', kind: '12v', size: [2, 2], name: '12V' },
  { type: 'display', kind: 'waveshare-7.9', size: [8, 3], name: 'Display 7.9' },
];

function buildPalette() {
  const root = $('palette');
  PALETTE.forEach((p, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pal'; b.dataset.n = n;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = paletteIcon(p.type, p.size || [2, 1], p.kind) + `<span>${p.name}</span>` + (p.later ? '<small>after the MVP</small>' : '');
    if (p.later) { b.disabled = true; b.title = 'Spec section 6: switches and sockets come after the MVP'; }
    b.addEventListener('click', () => {
      const same = state.placing && state.placing.n === n;
      setPlacing(same ? null : { n, type: p.type, kind: p.kind, d: p.d, size: p.size ? p.size.slice() : state.blank.slice() });
    });
    root.append(b);
  });
  for (const [id, k] of [['f-bw', 0], ['f-bh', 1]]) {
    $(id).addEventListener('change', (ev) => {
      const v = parseNumber(ev.target.value);
      if (Number.isInteger(v) && v >= 1 && v <= MAX_GRID) {
        state.blank[k] = v;
        if (state.placing && state.placing.type === 'blank') state.placing.size = state.blank.slice();
        ev.target.classList.remove('bad');
      } else ev.target.classList.add('bad');
      render();
    });
  }
}

function setPlacing(p) {
  state.placing = p;
  if (p) state.sel = null;
  editor.clearHover();
  render();
}

// ---------- forms ----------

function setVal(input, v) {
  if (document.activeElement !== input && input.value !== String(v)) input.value = String(v);
}
function pressToggle(root, value) {
  for (const b of root.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === value));
}
function onToggle(root, fn) {
  root.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) fn(b.dataset.v); });
}
function numberField(id, ok, apply) {
  const el = $(id);
  el.addEventListener('change', () => {
    const v = parseNumber(el.value);
    if (v === undefined || !ok(v)) { el.classList.add('bad'); toast('That value is not allowed here.'); return; }
    el.classList.remove('bad');
    change((l) => apply(l, v));
  });
}

function bindForms() {
  $('f-name').addEventListener('change', (ev) => {
    const v = ev.target.value.trim();
    if (!v) { ev.target.classList.add('bad'); return; }
    ev.target.classList.remove('bad');
    change((l) => { l.name = v; });
  });
  numberField('f-cols', (v) => Number.isInteger(v) && v >= 1 && v <= MAX_GRID, (l, v) => { l.grid[0] = v; });
  numberField('f-rows', (v) => Number.isInteger(v) && v >= 1 && v <= MAX_GRID, (l, v) => { l.grid[1] = v; });
  numberField('f-bedx', (v) => v >= 50 && v <= 2000, (l, v) => { l.bed[0] = v; });
  numberField('f-bedy', (v) => v >= 50 && v <= 2000, (l, v) => { l.bed[1] = v; });
  onToggle($('t-fixing'), (v) => change((l) => { l.fixing = v; }));
  onToggle($('t-mount'), (v) => change((l) => { l.mount = v; }));

  onToggle($('t-box'), (v) => change((l) => {
    if (v === 'none') delete l.box;
    else if (!l.box || l.box.type !== v) {
      const keep = l.box && l.box.cable, rail = l.box && l.box.rail;
      l.box = defaultBox(v);
      if (keep) l.box.cable = keep;
      if (rail) { l.box.rail = rail; delete l.box.fix; }
    }
  }));
  numberField('f-angle', (v) => v >= 0 && v <= 60, (l, v) => { l.box.angle = v; });
  numberField('f-extra', (v) => v >= 0 && v <= 200, (l, v) => { l.box.extra_depth = v; });
  $('f-fix').addEventListener('change', (ev) => change((l) => { l.box.fix = ev.target.value; }));
  onToggle($('t-rail'), (v) => change((l) => {
    if (v === 'none') {
      delete l.box.rail;
      if (l.box.type === 'wall' && !l.box.fix) l.box.fix = 'vhb';
    } else {
      l.box.rail = Object.assign({ d: 25, angle: 0 }, l.box.rail, { on: v });
      if (l.box.type === 'wall') delete l.box.fix;     // the clamp holds a wall box, no other fixing
    }
  }));
  $('f-rail-d').addEventListener('change', (ev) => change((l) => { l.box.rail.d = Number(ev.target.value); }));
  numberField('f-rail-angle', (v) => v >= 0 && v < 180, (l, v) => { l.box.rail.angle = v; });
  $('add-cable').addEventListener('click', () => change((l) => { (l.box.cable = l.box.cable || []).push({ at: 'bottom-back', w: 5, h: 10 }); }));

  // selected element
  onToggle($('t-peg'), (v) => change((l) => {
    const e = l.elements[state.sel];
    if (v === 'peg') e.fixing = 'peg'; else delete e.fixing;
  }));
  $('f-label').addEventListener('change', (ev) => change((l) => {
    const e = l.elements[state.sel], t = ev.target.value;
    if (!t.trim()) delete e.label;
    else e.label = { text: t, style: (e.label && e.label.style) || 'engraved' };
  }));
  onToggle($('t-lstyle'), (v) => change((l) => {
    const e = l.elements[state.sel];
    if (e.label) e.label.style = v;
    else toast('Type a label first.');
  }));
  $('sel-turn').addEventListener('click', () => {
    const e = state.layout.elements[state.sel];
    const size = [e.size[1], e.size[0]];
    if (!canPlace(state.layout, e.at, size, state.sel)) { toast('No room to turn it here.'); return; }
    change((l) => { l.elements[state.sel].size = size; });
  });
  $('sel-dup').addEventListener('click', () => {
    const e = state.layout.elements[state.sel];
    const at = findFree(state.layout, e.size);
    if (!at) { toast('No free place of that size. Add columns or rows first.'); return; }
    change((l) => { const c = clone(e); c.at = at; l.elements.push(c); state.sel = l.elements.length - 1; });
  });
  $('sel-del').addEventListener('click', () => removeElement(state.sel));
  $('f-device').addEventListener('change', (ev) => {
    const [kind, d] = ev.target.value.split(':');
    const e = state.layout.elements[state.sel];
    const next = Object.assign({}, e, { kind, d: d ? Number(d) : undefined });
    if (!d) delete next.d;
    // a larger device grows its tile from the same corner, when there is room
    const dev = deviceOf(next), need = deviceSize(dev);
    let size = e.size;
    if (tileOpening(e.size) < dev.pass) {
      const turned = e.size[0] < e.size[1] ? [need[1], need[0]] : need;
      if (canPlace(state.layout, e.at, turned, state.sel)) size = turned;
      else toast('Not enough room here for the larger tile, see Checks.');
    }
    change((l) => {
      const x = l.elements[state.sel];
      x.kind = kind; x.size = size.slice();
      if (d) x.d = Number(d); else delete x.d;
    });
  });

  // view and layers
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  document.querySelectorAll('[data-layer]').forEach((b) => b.addEventListener('click', () => {
    state.show[b.dataset.layer] = !state.show[b.dataset.layer]; render();
  }));
  $('undo').addEventListener('click', () => stepHistory(undo, redo));
  $('redo').addEventListener('click', () => stepHistory(redo, undo));
  document.addEventListener('keydown', (ev) => {
    const t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    const k = ev.key.toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && k === 'z' && !ev.shiftKey) { stepHistory(undo, redo); ev.preventDefault(); }
    else if ((ev.ctrlKey || ev.metaKey) && (k === 'y' || (k === 'z' && ev.shiftKey))) { stepHistory(redo, undo); ev.preventDefault(); }
    else if (k === 'escape' && state.placing) setPlacing(null);
  });

  // files
  $('dl-layout').addEventListener('click', () => download(slug(state.layout.name) + '.json', toJSON(state.layout), 'application/json'));
  $('dl-parts').addEventListener('click', () => download('parts.txt', partsText(state.layout), 'text/plain'));
  $('dl-template').addEventListener('click', () => {
    if (state.issues.some((m) => m.level === 'error')) toast('The layout has errors, the template may be wrong.');
    download(slug(state.layout.name) + '-drilling.svg', drillingTemplate(state.layout), 'image/svg+xml');
  });
  $('copy-link').addEventListener('click', async () => {
    const url = location.origin + location.pathname + encodeLayout(JSON.stringify(toFileObject(state.layout)));
    try { await navigator.clipboard.writeText(url); toast('Link copied. It holds the whole layout.'); } catch (e) { window.prompt('Copy this link:', url); }
  });
  $('open-file').addEventListener('change', (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    if (f.size > 1e6) { toast('That file is too large for a layout.'); return; }
    f.text().then((text) => {
      const p = parseLayout(text);
      if (p.error) { toast(p.error); return; }
      if (!shapeOk(p.layout)) { toast('The file has no usable grid, elements and bed.'); return; }
      state.sel = null; state.placing = null;
      commit(p.layout);
      toast(`Opened "${p.layout.name}".`);
    });
  });
  $('reset').addEventListener('click', () => {
    if (!window.confirm('Start a new panel? The current layout stays in undo until you close the page.')) return;
    state.sel = null; state.placing = null;
    commit(defaultLayout());
  });

  // day and night
  document.querySelectorAll('[data-mode-btn]').forEach((b) => b.addEventListener('click', () => {
    document.documentElement.dataset.mode = b.dataset.modeBtn;
    try { localStorage.setItem(MODE, b.dataset.modeBtn); } catch (e) { /* storage blocked */ }
    render();
  }));
  // phone tabs
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    $('page').dataset.tab = b.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (b.dataset.tab === 'layout') render();
  }));
  $('page').dataset.tab = 'layout';
  $('checks').addEventListener('click', (ev) => {
    const ln = ev.target.closest('[data-el]');
    if (ln) { state.sel = Number(ln.dataset.el); state.placing = null; render(); }
  });
}

function findFree(layout, size) {
  for (let r = 0; r <= layout.grid[1] - size[1]; r++) {
    for (let c = 0; c <= layout.grid[0] - size[0]; c++) if (canPlace(layout, [c, r], size, -1)) return [c, r];
  }
  return null;
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

let toastTimer = 0;
function toast(text) {
  const t = $('toast');
  t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
}

// ---------- 3D ----------

function setView(v) {
  state.view = v;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  // an SVG element has no `hidden` property, so toggle the attribute itself
  $('editor').toggleAttribute('hidden', v !== '2d');
  $('view3d').toggleAttribute('hidden', v !== '3d');
  $('t-layers').toggleAttribute('hidden', v !== '2d');
  if (v === '3d' && !preview && !previewLoading) {
    previewLoading = import('./preview3d.js').then((m) => {
      preview = m.createPreview($('view3d'));
      previewLoading = null;
      render();
    }).catch((e) => { previewLoading = null; toast('3D view could not start: ' + e.message); setView('2d'); });
  }
  render();
}

// ---------- render ----------

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const code = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');

function render() {
  const L = state.layout;
  const issues = validate(L);
  state.issues = issues;
  const errors = issues.filter((m) => m.level === 'error').length, warns = issues.length - errors;
  const mode = document.documentElement.dataset.mode;
  document.querySelectorAll('[data-mode-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modeBtn === mode)));

  // header
  const st = $('status');
  st.className = 'status ' + (errors ? 'fail' : warns ? 'warn' : 'ok');
  $('status-text').textContent = errors ? `${errors} error${errors > 1 ? 's' : ''}` : warns ? `Valid, ${warns} note${warns > 1 ? 's' : ''}` : 'Layout valid';
  const ps = shapeOk(L) ? panelSize(L) : null;
  $('size-chip').textContent = ps ? `${L.grid[0]} x ${L.grid[1]} units, ${fmt(ps.w)} x ${fmt(ps.h)} mm` : '-';
  $('tab-count').textContent = errors ? String(errors) : '';
  $('card-checks').className = 'sk-card ' + (errors ? 'theme-red' : warns ? 'theme-orange' : 'theme-green');

  // panel form
  setVal($('f-name'), L.name || '');
  setVal($('f-cols'), L.grid[0]); setVal($('f-rows'), L.grid[1]);
  setVal($('f-bedx'), L.bed[0]); setVal($('f-bedy'), L.bed[1]);
  pressToggle($('t-fixing'), L.fixing); pressToggle($('t-mount'), L.mount);
  // with a box the frame is part of the shell, so there are no frame screws to choose
  for (const btn of $('t-mount').querySelectorAll('button')) btn.disabled = !!L.box;
  $('t-mount').title = L.box ? 'Not used with a box: the frame is part of the box shell.' : '';

  // box form
  const box = L.box;
  pressToggle($('t-box'), box ? box.type : 'none');
  $('box-fields').hidden = !box;
  if (box) {
    $('fw-angle').hidden = box.type !== 'table';
    $('fw-fix').hidden = box.type !== 'wall' || !!box.rail;
    const rail = box.rail;
    pressToggle($('t-rail'), rail ? rail.on : 'none');
    $('rail-back').textContent = box.type === 'table' ? 'Back wall' : 'Back';
    $('rail-bottom').textContent = box.type === 'table' ? 'Base' : 'Bottom';
    $('rail-fields').hidden = !rail;
    if (rail) {
      const sel = $('f-rail-d');
      if (![...sel.options].some((o) => Number(o.value) === rail.d)) {
        const o = document.createElement('option'); o.value = String(rail.d); o.textContent = `${rail.d} mm (from the file)`; sel.append(o);
      }
      if (document.activeElement !== sel) sel.value = String(rail.d);
      setVal($('f-rail-angle'), rail.angle || 0);
      $('rail-90').textContent = rail.on === 'bottom' ? (box.type === 'table' ? 'front to back' : 'out from the bulkhead') : 'up and down';
    }
    if (box.type === 'table') setVal($('f-angle'), box.angle);
    if (box.type === 'wall' && document.activeElement !== $('f-fix')) $('f-fix').value = box.fix;
    setVal($('f-extra'), box.extra_depth || 0);
    renderCables(box);
    const v = errors ? null : boxView(L);
    const svg = $('box-view');
    svg.toggleAttribute('hidden', !v);
    if (v) { svg.setAttribute('viewBox', v.viewBox); svg.innerHTML = v.svg; }
  }

  // palette
  document.querySelectorAll('.pal').forEach((b) => b.setAttribute('aria-pressed', String(!!state.placing && state.placing.n === Number(b.dataset.n))));
  $('blank-size').hidden = !(state.placing && state.placing.type === 'blank');
  setVal($('f-bw'), state.blank[0]); setVal($('f-bh'), state.blank[1]);
  $('hint').textContent = state.placing
    ? `Click or tap a cell to place a ${state.placing.type} ${state.placing.size[0]}x${state.placing.size[1]}. Press Esc or tap the button again to stop.`
    : L.elements.length ? 'Drag a tile to move it. Arrow keys move the selected tile, Delete removes it.' : 'Choose an element, then a cell.';

  // editor
  if (state.view === '2d') editor.render({ layout: L, sel: state.sel, placing: state.placing, issues, show: state.show });
  if (state.view === '3d' && preview) preview.update(L, mode);
  document.querySelectorAll('[data-layer]').forEach((b) => b.setAttribute('aria-pressed', String(state.show[b.dataset.layer])));
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  renderLegend(L);

  renderSelected(L);
  renderChecks(L, issues, errors);
  renderSizes(L, errors);
  renderParts(L, errors);
  $('json').textContent = toJSON(L);
}

function renderLegend(L) {
  const items = [
    ['var(--color-teal)', 'tile'],
    [L.mount === 'rear' ? 'var(--color-orange)' : 'var(--color-orange)', L.mount === 'rear' ? 'rear screw, nut pocket' : 'front screw under a tile'],
    ['rgba(var(--color-grey-rgb),0.9)', 'frame and bezel'],
    ['var(--color-green)', '6 o’clock LED'],
  ];
  const html = items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')
    + '<span>dashed tile: peg, dashed circle: window in a free cell</span>';
  if ($('legend').innerHTML !== html) $('legend').innerHTML = html;
}

let cablesShown = '';
function renderCables(box) {
  const root = $('cables');
  const key = JSON.stringify(box.cable || []) + box.type;
  // Keep the rows while a size is being typed, so the field is not replaced under the cursor.
  const typing = root.contains(document.activeElement) && document.activeElement.matches('input');
  if (key === cablesShown || typing) return;
  cablesShown = key;
  root.textContent = '';
  (box.cable || []).forEach((c, i) => {
    const row = document.createElement('div');
    row.className = 'cable-row';
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', `Cable exit ${i + 1} place`);
    for (const a of CABLE_AT) {
      if (box.type === 'table' && a.startsWith('top')) continue;
      const o = document.createElement('option'); o.value = a; o.textContent = cableName(a, box.type); sel.append(o);
    }
    sel.value = c.at;
    sel.addEventListener('change', () => change((l) => { l.box.cable[i].at = sel.value; }));
    const round = c.d !== undefined;
    const w = document.createElement('input'), h = document.createElement('input');
    for (const [inp, k, name] of [[w, round ? 'd' : 'w', round ? 'diameter' : 'width'], [h, 'h', 'height']]) {
      inp.type = 'text'; inp.inputMode = 'decimal';
      inp.setAttribute('aria-label', `Cable exit ${i + 1} ${name}`);
      inp.placeholder = k === 'h' ? 'h' : k;
      inp.value = c[k] !== undefined ? String(c[k]) : '';
      inp.addEventListener('change', () => {
        const v = parseNumber(inp.value);
        if (v === undefined || v <= 0 || v > 100) { inp.classList.add('bad'); return; }
        change((l) => { l.box.cable[i][k] = v; });
      });
    }
    if (round) { h.disabled = true; h.placeholder = 'round'; }
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'btn slim danger'; del.textContent = 'x';
    del.setAttribute('aria-label', `Remove cable exit ${i + 1}`);
    del.addEventListener('click', () => {
      change((l) => { l.box.cable.splice(i, 1); });
      $('add-cable').focus();
    });
    row.append(sel, w, h, del);
    root.append(row);
  });
}

function cableName(at, type) {
  const back = at.endsWith('-back');
  const side = at.replace('-back', '');
  if (type === 'table') {
    const wall = side === 'bottom' ? 'back wall' : side + ' side';
    return wall + (back ? ', at the table, open below' : ', hole');
  }
  return side + ' wall' + (back ? ', at the bulkhead, open behind' : ', hole');
}

function renderSelected(L) {
  const card = $('card-sel');
  const e = state.sel !== null ? L.elements[state.sel] : null;
  card.hidden = !e;
  if (!e) return;
  const dev = deviceOf(e);
  const name = e.type === 'knob' ? 'Knob' : e.type === 'blank' ? 'Blank' : dev ? dev.name[0].toUpperCase() + dev.name.slice(1) : e.type;
  $('sw-device').hidden = !(e.type === 'switch' || e.type === 'socket');
  if (e.type === 'switch' || e.type === 'socket') {
    const sel = $('f-device');
    const opts = e.type === 'switch'
      ? [['toggle', 'Toggle switch, 12 mm'], ...BUTTON_D.map((d) => [`button:${d}`, `Push button, ${d} mm`])]
      : [['usb', 'USB socket'], ['12v', '12V socket']];
    const key = opts.map((o) => o[0]).join();
    if (sel.dataset.key !== key) { sel.innerHTML = opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); sel.dataset.key = key; }
    const v = e.kind === 'button' ? `button:${e.d === undefined ? 16 : e.d}` : e.kind;
    if (document.activeElement !== sel) sel.value = v;
  }
  $('sel-title').textContent = `${name} ${e.size ? e.size.join('x') : ''}, element ${state.sel + 1}`;
  $('sel-at').textContent = e.at ? `col ${e.at[0]}, row ${e.at[1]}` : '-';
  $('sel-size').textContent = e.size ? `${fmt(e.size[0] * SPEC.U - SPEC.GAP)} x ${fmt(e.size[1] * SPEC.U - SPEC.GAP)}` : '-';
  $('sw-peg').hidden = L.fixing !== 'lock';
  pressToggle($('t-peg'), e.fixing === 'peg' ? 'peg' : 'pin');
  setVal($('f-label'), e.label ? e.label.text : '');
  pressToggle($('t-lstyle'), e.label ? e.label.style : '');
  const square = e.size && e.size[0] === e.size[1];
  $('sel-turn').hidden = square;
}

let checksShown = '';
function renderChecks(L, issues, errors) {
  const lines = issues.map((m) => ({ text: m.text, s: m.level === 'error' ? ['FAIL', 'fail'] : ['NOTE', 'warn'], el: m.el }));
  if (!errors) {
    const split = framePieces(L);
    const { screws } = frameScrews(L, split.pieces);
    if (L.box) lines.push({ text: 'Frame printed as part of the box shell, no frame screws.', s: ['OK', 'ok'] });
    else {
      lines.push({ text: `Frame in ${split.pieces.length} piece${split.pieces.length > 1 ? 's' : ''} for a ${L.bed[0]} x ${L.bed[1]} bed.`, s: ['OK', 'ok'] });
      lines.push({ text: `${screws.length} ${L.mount} frame screws, spread to the edges.`, s: ['OK', 'ok'] });
    }
    const rp = L.box && railPlace(L);
    if (rp) lines.push({ text: `Rail clamp for a ${rp.clamp.d} pipe on ${rp.face}, pipe at ${rp.angle}°, fits.`, s: ['OK', 'ok'] });
    lines.push({ text: `The layout file passes the checks of spec draft ${SPEC.draft}, section 8.`, s: ['OK', 'ok'] });
  }
  const html = lines.map((l) => `<div class="ln"${l.el !== undefined ? ` data-el="${l.el}" title="Select this element"` : ''}><span class="m">${code(l.text)}</span><span class="s ${l.s[1]}">[ ${l.s[0]} ]</span></div>`).join('');
  if (html !== checksShown) { $('checks').innerHTML = html; checksShown = html; }
}

function kvRows(rows) {
  return rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
}

function renderSizes(L, errors) {
  const ps = panelSize(L);
  const rows = [
    ['Panel outline', `${fmt(ps.w)} x ${fmt(ps.h)}`],
    ['Tile area', `${fmt(ps.tw)} x ${fmt(ps.th)}`],
    ['Tile face above the surface', fmt(SPEC.TILE_T + SPEC.FRAME_T)],
  ];
  if (L.elements.some((e) => e.type === 'knob')) rows.push(['Room behind the surface', `${SPEC.CUP_REACH} cup + cable`]);
  const devs = L.elements.map(deviceOf).filter(Boolean);
  if (devs.length) rows.push(['Room behind for devices', `up to ${Math.max(...devs.map((d) => d.room))}, wires included`]);
  if (!errors) {
    const split = framePieces(L);
    split.pieces.forEach((p, i) => rows.push([split.pieces.length > 1 ? `Frame piece ${i + 1}` : 'Frame', `${fmt(p.w)} x ${fmt(p.h)} x ${SPEC.TILE_T + SPEC.FRAME_T}`]));
    const b = boxSizes(L);
    if (b && b.type === 'table') {
      rows.push(['Box footprint', `${fmt(b.depth)} x ${fmt(b.width)}`]);
      rows.push(['Box front, back edge', `${fmt(b.front)}, ${fmt(b.back)}`]);
      rows.push(['Face centre above the table', fmt(b.centre)]);
    } else if (b) {
      rows.push(['Box', `${fmt(b.width)} x ${fmt(b.height)}, ${fmt(b.depth)} deep`]);
      rows.push(L.box.rail ?['Back plate to the tile face', fmt(b.total)] : ['Bulkhead to the tile face', fmt(b.total)]);
    }
    const rp = b && railPlace(L);
    if (rp) {
      rows.push(['Rail clamp on the box', `${fmt(rp.exU)} x ${fmt(rp.exV)}, ${fmt(rp.clamp.stack)} high`]);
      rows.push(['Pipe axis out from the box', fmt(rp.clamp.axis)]);
    }
  }
  const html = kvRows(rows);
  if ($('sizes').innerHTML !== html) $('sizes').innerHTML = html;
}

function renderParts(L, errors) {
  if (errors) { $('parts').innerHTML = '<tr><td></td><td>Fix the errors in Checks first.</td></tr>'; return; }
  const rows = partsList(L);
  let html = '';
  for (const g of ['print', 'buy']) {
    const r = rows.filter((x) => x.group === g);
    if (!r.length) continue;
    html += `<tr class="group"><td></td><td>${g === 'print' ? 'Print' : 'Buy'}</td></tr>`;
    html += r.map((x) => `<tr><td>${x.count}</td><td>${esc(x.part)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</td></tr>`).join('');
  }
  if ($('parts').innerHTML !== html) $('parts').innerHTML = html;
}

// ---------- go ----------

$('spec-draft').textContent = SPEC.draft;
state.layout = loadInitial();
buildPalette();
bindForms();
render();
