// SPDX-License-Identifier: Apache-2.0
// The 2D layout editor: an SVG in mm, drawn from the layout, with place, select, drag and keyboard moves.
import { SPEC, panelSize, elementRect, pinCentres, freeCells, canPlace, framePieces, frameScrews, fmt, deviceOf } from './model.js';

const NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MARGIN = 14;

function roundRectPath(x, y, w, h, r) {
  return `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}`
    + `H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`;
}

function hexPath(x, y, f, flatsVertical) {
  const r = f / Math.sqrt(3), pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (flatsVertical ? 90 : 0) + 60 * i;
    pts.push(`${fmt(x + r * Math.cos(a * Math.PI / 180))},${fmt(y + r * Math.sin(a * Math.PI / 180))}`);
  }
  return 'M' + pts.join('L') + 'Z';
}

/**
 * @param {SVGSVGElement} svg
 * @param {{ onPlace(at:number[]):void, onSelect(i:number|null):void, onMove(i:number, at:number[]):void,
 *           onRemove(i:number):void, onCancelPlace():void }} cb
 */
export function createEditor(svg, cb) {
  svg.setAttribute('tabindex', '0');
  const root = document.createElementNS(NS, 'g');
  const overlay = document.createElementNS(NS, 'g');
  svg.append(root, overlay);
  let st = null;          // last state drawn
  let drag = null;        // { i, grab: [dc, dr], at, moved }
  let hover = null;       // cell under the pointer while placing

  function toMM(ev) {
    const p = svg.createSVGPoint();
    p.x = ev.clientX; p.y = ev.clientY;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const q = p.matrixTransform(m.inverse());
    return { x: q.x, y: q.y };
  }
  const cellAt = (mm) => [Math.floor(mm.x / SPEC.U), Math.floor(mm.y / SPEC.U)];

  function placeAt(cell) {
    const { layout, placing } = st;
    const [gw, gh] = layout.grid;
    // keep the element inside the grid when the pointer is near the right or bottom edge
    const at = [Math.max(0, Math.min(cell[0], gw - placing.size[0])), Math.max(0, Math.min(cell[1], gh - placing.size[1]))];
    return at;
  }

  function drawOverlay() {
    overlay.textContent = '';
    if (!st) return;
    const { layout, placing } = st;
    if (placing && hover) {
      const at = placeAt(hover);
      const ok = canPlace(layout, at, placing.size, -1);
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', at[0] * SPEC.U + 0.2); r.setAttribute('y', at[1] * SPEC.U + 0.2);
      r.setAttribute('width', placing.size[0] * SPEC.U - 0.4); r.setAttribute('height', placing.size[1] * SPEC.U - 0.4);
      r.setAttribute('class', 'e-ghost' + (ok ? '' : ' no'));
      overlay.append(r);
    }
  }

  function render(state) {
    st = state;
    const { layout, sel, issues, show } = state;
    const els = drag && drag.moved ? layout.elements.map((e, i) => (i === drag.i ? Object.assign({}, e, { at: drag.at }) : e)) : layout.elements;
    const L = Object.assign({}, layout, { elements: els });
    const { tw, th } = panelSize(L);
    const B = SPEC.BEZEL;
    const vb = [-B - MARGIN, -B - MARGIN, tw + 2 * (B + MARGIN), th + 2 * (B + MARGIN)];
    svg.setAttribute('viewBox', vb.map(fmt).join(' '));
    const bad = new Map();
    for (const m of issues || []) if (m.el !== undefined) bad.set(m.el, m.level === 'error' || bad.get(m.el) === 'error' ? 'error' : 'warn');

    const split = framePieces(L);
    const { screws } = frameScrews(L, split.ok ? split.pieces : null);
    const screwCell = new Set(screws.map((s) => Math.floor(s.x / SPEC.U) + ',' + Math.floor(s.y / SPEC.U)));
    const o = [];
    // frame: slope band and the flat under the tiles
    o.push(`<path class="e-slope" fill-rule="evenodd" d="${roundRectPath(-B, -B, tw + 2 * B, th + 2 * B, B)}M0,0H${tw}V${th}H0Z"/>`);
    o.push(`<path class="e-frame" fill="none" d="${roundRectPath(-B, -B, tw + 2 * B, th + 2 * B, B)}"/>`);
    o.push(`<rect class="e-frame" x="0" y="0" width="${tw}" height="${th}"/>`);
    // column and row numbers
    for (let c = 0; c < L.grid[0]; c++) o.push(`<text class="e-coord" x="${(c + 0.5) * SPEC.U}" y="${-B - 4}">${c}</text>`);
    for (let r = 0; r < L.grid[1]; r++) o.push(`<text class="e-coord" x="${-B - 4}" y="${(r + 0.5) * SPEC.U}">${r}</text>`);
    // free cells
    for (const [c, r] of freeCells(L)) {
      o.push(`<rect class="e-free" data-cell="${c},${r}" x="${c * SPEC.U}" y="${r * SPEC.U}" width="${SPEC.U}" height="${SPEC.U}"/>`);
      o.push(`<rect class="e-cell" x="${c * SPEC.U + 0.2}" y="${r * SPEC.U + 0.2}" width="${SPEC.U - 0.4}" height="${SPEC.U - 0.4}" pointer-events="none"/>`);
      if (!screwCell.has(c + ',' + r)) o.push(`<circle class="e-window" cx="${(c + 0.5) * SPEC.U}" cy="${(r + 0.5) * SPEC.U}" r="${SPEC.WINDOW_D / 2}" pointer-events="none"/>`);
    }
    // tiles
    els.forEach((e, i) => {
      if (!e || !Array.isArray(e.at) || !Array.isArray(e.size)) return;
      const R = elementRect(e);
      const cls = ['e-tile', e.type === 'blank' ? 'blank' : '', e.fixing === 'peg' ? 'peg' : '',
        bad.get(i) === 'error' ? 'bad' : bad.get(i) === 'warn' ? 'warn' : ''].join(' ').trim();
      o.push(`<g data-i="${i}"><rect class="${cls}" x="${R.x + 0.2}" y="${R.y + 0.2}" width="${R.w - 0.4}" height="${R.h - 0.4}"/>`);
      if (e.type === 'knob') {
        o.push(`<circle class="e-ring" cx="${R.cx}" cy="${R.cy}" r="${SPEC.RING_D / 2}" pointer-events="none"/>`);
        o.push(`<circle class="e-grip" cx="${R.cx}" cy="${R.cy}" r="${SPEC.GRIP_D / 2}" pointer-events="none"/>`);
        o.push(`<path class="e-slot" d="M${R.cx},${R.cy - SPEC.GRIP_D / 2 + 2}V${R.cy - SPEC.GRIP_D / 2 + 8}" pointer-events="none"/>`);
        o.push(`<circle class="e-led" cx="${R.cx}" cy="${R.cy + (SPEC.RING_D / 2 + SPEC.GRIP_D / 2) / 2}" r="1.1" pointer-events="none"/>`);
      }
      const dev = deviceOf(e);
      if (dev) o.push(deviceDrawing(e, dev, R.cx, R.cy));
      if (e.label && e.label.text) {
        const t = e.label.text;
        const dev = deviceOf(e);
        let fs = Math.max(3, Math.min(9, (R.w - 8) / (t.length * 0.68), R.h * 0.35));
        if (dev) fs = Math.max(2.5, Math.min(fs, R.h / 2 - dev.face - 2));      // below the device, above the tile edge
        const y = e.type === 'knob' ? R.y + R.h - 4 - fs / 2 : dev ? R.y + R.h - 1.5 - fs / 2 : R.cy;
        o.push(`<text class="e-label" x="${R.cx}" y="${y}" font-size="${fmt(fs)}"${e.label.style === 'inlay' ? ' fill-opacity="0.75"' : ''}>${esc(t)}</text>`);
      }
      if (show.pins) {
        for (const [x, y] of pinCentres(e)) {
          if (L.fixing === 'm3') o.push(`<circle class="e-pin" cx="${x}" cy="${y}" r="3" pointer-events="none"/><path class="e-slot" d="M${x - 1.6},${y}H${x + 1.6}M${x},${y - 1.6}V${y + 1.6}"/>`);
          else if (e.fixing === 'peg') o.push(`<circle class="e-peg" cx="${x}" cy="${y}" r="2.5" pointer-events="none"/>`);
          else o.push(`<circle class="e-pin" cx="${x}" cy="${y}" r="${SPEC.PIN_HEAD / 2}" pointer-events="none"/><path class="e-slot" d="M${x - 2.8},${y}H${x + 2.8}" pointer-events="none"/>`);
        }
      }
      o.push('</g>');
    });
    // frame screws
    if (show.screws) {
      for (const s of screws) {
        if (L.mount === 'rear') {
          const vertical = s.kind === 'bezel' && (Math.abs(s.y) < 4 || Math.abs(s.y - th) < 4);
          o.push(`<path class="e-screw" d="${hexPath(s.x, s.y, SPEC.NUT_F, vertical)}"/><circle class="e-screw" cx="${fmt(s.x)}" cy="${fmt(s.y)}" r="1.7"/>`);
        } else {
          o.push(`<circle class="e-screw" cx="${s.x}" cy="${s.y}" r="${SPEC.SCREW_HEAD / 2}"/><path class="e-screw" d="M${s.x - 2},${s.y}H${s.x + 2}M${s.x},${s.y - 2}V${s.y + 2}"/>`);
        }
      }
    }
    // frame splits
    if (split.ok) {
      for (const k of split.cutsX) o.push(`<path class="e-cut" d="M${k * SPEC.U},${-B}V${th + B}"/>`);
      for (const k of split.cutsY) o.push(`<path class="e-cut" d="M${-B},${k * SPEC.U}H${tw + B}"/>`);
    }
    // dimensions
    const dy = th + B + 7, dx = tw + B + 7;
    o.push(`<path class="e-dimline" d="M${-B},${dy - 2}V${dy + 2}M${-B},${dy}H${tw + B}M${tw + B},${dy - 2}V${dy + 2}"/>`);
    o.push(`<text class="e-dim" x="${tw / 2}" y="${dy - 1.6}">${fmt(tw + 2 * B)}</text>`);
    o.push(`<path class="e-dimline" d="M${dx - 2},${-B}H${dx + 2}M${dx},${-B}V${th + B}M${dx - 2},${th + B}H${dx + 2}"/>`);
    o.push(`<text class="e-dim" transform="translate(${dx - 1.6},${th / 2}) rotate(-90)">${fmt(th + 2 * B)}</text>`);
    // selection brackets
    if (sel !== null && els[sel] && Array.isArray(els[sel].at)) {
      const R = elementRect(els[sel]), k = 6, x0 = R.x - 1, y0 = R.y - 1, x1 = R.x + R.w + 1, y1 = R.y + R.h + 1;
      o.push(`<path class="e-sel" d="M${x0},${y0 + k}V${y0}H${x0 + k}M${x1 - k},${y0}H${x1}V${y0 + k}M${x1},${y1 - k}V${y1}H${x1 - k}M${x0 + k},${y1}H${x0}V${y1 - k}"/>`);
    }
    root.innerHTML = o.join('');
    drawOverlay();
  }

  svg.addEventListener('pointermove', (ev) => {
    if (!st) return;
    const mm = toMM(ev);
    if (drag) {
      const cell = cellAt(mm);
      const e = st.layout.elements[drag.i];
      const at = [cell[0] - drag.grab[0], cell[1] - drag.grab[1]];
      if ((at[0] !== drag.at[0] || at[1] !== drag.at[1]) && canPlace(st.layout, at, e.size, drag.i)) {
        drag.at = at; drag.moved = true; render(st);
      }
      return;
    }
    if (st.placing) {
      const c = cellAt(mm);
      const inside = c[0] >= 0 && c[1] >= 0 && c[0] < st.layout.grid[0] && c[1] < st.layout.grid[1];
      const next = inside ? c : null;
      if (String(next) !== String(hover)) { hover = next; drawOverlay(); }
    }
  });
  svg.addEventListener('pointerleave', () => { if (hover) { hover = null; drawOverlay(); } });

  svg.addEventListener('pointerdown', (ev) => {
    if (!st || ev.button > 0) return;
    svg.focus({ preventScroll: true });
    const mm = toMM(ev);
    const g = ev.target.closest && ev.target.closest('[data-i]');
    if (st.placing) {
      const c = cellAt(mm);
      if (c[0] < 0 || c[1] < 0 || c[0] >= st.layout.grid[0] || c[1] >= st.layout.grid[1]) return;
      const at = placeAt(c);
      if (canPlace(st.layout, at, st.placing.size, -1)) cb.onPlace(at);
      return;
    }
    if (g) {
      const i = Number(g.getAttribute('data-i'));
      const e = st.layout.elements[i];
      const cell = cellAt(mm);
      drag = { i, grab: [cell[0] - e.at[0], cell[1] - e.at[1]], at: e.at.slice(), moved: false };
      svg.setPointerCapture(ev.pointerId);
      if (st.sel !== i) cb.onSelect(i);
    } else {
      cb.onSelect(null);
    }
  });
  const endDrag = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) cb.onMove(d.i, d.at); else if (st) render(st);
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', () => { drag = null; if (st) render(st); });

  svg.addEventListener('keydown', (ev) => {
    if (!st) return;
    if (ev.key === 'Escape') {
      if (st.placing) cb.onCancelPlace(); else cb.onSelect(null);
      ev.preventDefault(); return;
    }
    const i = st.sel;
    if (i === null || !st.layout.elements[i]) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (d) {
      const e = st.layout.elements[i];
      const at = [e.at[0] + d[0], e.at[1] + d[1]];
      if (canPlace(st.layout, at, e.size, i)) cb.onMove(i, at);
      ev.preventDefault();
    } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
      cb.onRemove(i); ev.preventDefault();
    }
  });

  return { render, clearHover() { hover = null; drawOverlay(); } };
}

/** A switch, button or socket seen from the front, in mm around its centre. */
function deviceDrawing(e, dev, x, y) {
  if (dev.display) {
    const [ww, wh] = dev.win, [gw, gh] = dev.glass;
    return `<g pointer-events="none"><rect class="e-ring" x="${fmt(x - gw / 2)}" y="${fmt(y - gh / 2)}" width="${fmt(gw)}" height="${fmt(gh)}" stroke-dasharray="2 2"/>`
      + `<rect class="e-dev-hole" x="${fmt(x - ww / 2)}" y="${fmt(y - wh / 2)}" width="${fmt(ww)}" height="${fmt(wh)}"/>`
      + `<text class="e-dev-text" x="${x}" y="${y}">${esc(dev.name)}</text></g>`;
  }
  const g = [`<g pointer-events="none">`, `<circle class="e-dev-hole" cx="${x}" cy="${y}" r="${fmt(dev.hole / 2)}"/>`];
  if (e.kind === 'toggle') {
    g.push(`<circle class="e-ring" cx="${x}" cy="${y}" r="7"/>`);
    g.push(`<path class="e-lever" d="M${x},${y}V${y - 10}"/><circle class="e-grip" cx="${x}" cy="${y - 10}" r="2"/>`);
  } else if (e.kind === 'button') {
    g.push(`<circle class="e-ring" cx="${x}" cy="${y}" r="${fmt(dev.hole / 2 + 2)}"/>`);
    g.push(`<circle class="e-grip" cx="${x}" cy="${y}" r="${fmt(dev.hole / 2 - 1)}"/>`);
  } else {
    g.push(`<circle class="e-ring" cx="${x}" cy="${y}" r="19"/><circle class="e-grip" cx="${x}" cy="${y}" r="17"/>`);
    g.push(`<text class="e-dev-text" x="${x}" y="${y}">${e.kind === 'usb' ? 'USB' : '12V'}</text>`);
  }
  g.push('</g>');
  return g.join('');
}

/** Small icon of an element for the palette, in a 40 x 40 box. */
export function paletteIcon(type, size, kind) {
  const s = 36 / Math.max(size[0], size[1], 2);
  const w = size[0] * s, h = size[1] * s, x = (40 - w) / 2, y = (40 - h) / 2;
  let o = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="currentColor" stroke-width="1"/>`;
  if (type === 'knob') {
    o += `<circle cx="20" cy="20" r="${SPEC.RING_D / 2 / SPEC.U * s}" fill="none" stroke="var(--color-teal)" stroke-width="1"/>`;
    o += `<circle cx="20" cy="20" r="${SPEC.GRIP_D / 2 / SPEC.U * s}" fill="rgba(var(--color-teal-rgb),0.3)"/>`;
  } else if (type === 'blank') {
    o += `<path d="M${x + 4},20H${x + w - 4}" stroke="var(--text-muted)" stroke-width="1.5"/>`;
  } else if (type === 'display') {
    o += `<rect x="${x + w * 0.1}" y="${y + h * 0.15}" width="${w * 0.8}" height="${h * 0.7}" fill="rgba(var(--color-teal-rgb),0.3)" stroke="var(--color-teal)" stroke-width="1"/>`;
  } else if (kind === 'toggle') {
    o += `<circle cx="20" cy="20" r="${7 / SPEC.U * s}" fill="none" stroke="var(--color-teal)" stroke-width="1"/>`;
    o += `<path d="M20,20V${20 - 10 / SPEC.U * s}" stroke="var(--color-teal)" stroke-width="1.5"/>`;
  } else if (kind === 'button') {
    o += `<circle cx="20" cy="20" r="${10 / SPEC.U * s}" fill="rgba(var(--color-teal-rgb),0.3)" stroke="var(--color-teal)" stroke-width="1"/>`;
  } else if (kind === 'usb' || kind === '12v') {
    o += `<circle cx="20" cy="20" r="${19 / SPEC.U * s}" fill="none" stroke="var(--color-teal)" stroke-width="1"/>`;
    o += `<text x="20" y="22.5" font-size="7" text-anchor="middle" fill="var(--color-teal)" font-family="var(--font-data)">${kind === 'usb' ? 'USB' : '12V'}</text>`;
  } else {
    o += `<circle cx="20" cy="20" r="5" fill="none" stroke="currentColor" stroke-width="1"/>`;
  }
  return o + '</svg>';
}
