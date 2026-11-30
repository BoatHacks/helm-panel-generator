// SPDX-License-Identifier: Apache-2.0
// Drilling template for the boat surface: SVG at 1:1, black on white for paper (spec section 9).
import { openingOutline, SPEC, panelSize, openings, framePieces, frameScrews, fmt } from './model.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function roundRect(x, y, w, h, r) {
  return `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}`
    + `H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`;
}

function cross(x, y, r) {
  return `<path d="M${x - r},${y}H${x + r}M${x},${y - r}V${y + r}" />`;
}

/** SVG text of the drilling template. Paper size follows the panel plus a margin for the title and scale. */
export function drillingTemplate(layout) {
  const { w, h, tw, th } = panelSize(layout);
  const B = SPEC.BEZEL, M = 15, TOP = 22, BOT = 30;
  const W = w + 2 * M, H = h + TOP + BOT;
  const ox = M + B, oy = TOP + B;         // tile area origin on the paper
  const split = framePieces(layout);
  const { screws } = frameScrews(layout, split.ok ? split.pieces : null);
  const p = [];
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(W)}mm" height="${fmt(H)}mm" viewBox="0 0 ${fmt(W)} ${fmt(H)}">`);
  p.push(`<rect width="100%" height="100%" fill="#fff"/>`);
  p.push(`<g fill="none" stroke="#000" stroke-width="0.25">`);
  p.push(`<path d="${roundRect(M, TOP, w, h, B)}" stroke-dasharray="3 2"/>`);
  p.push(`<rect x="${ox}" y="${oy}" width="${tw}" height="${th}" stroke="#888" stroke-width="0.15"/>`);
  if (split.ok) {
    for (const k of split.cutsX) p.push(`<path d="M${ox + k * SPEC.U},${TOP}V${TOP + h}" stroke="#888" stroke-dasharray="1 1.5"/>`);
    for (const k of split.cutsY) p.push(`<path d="M${M},${oy + k * SPEC.U}H${M + w}" stroke="#888" stroke-dasharray="1 1.5"/>`);
  }
  const holes = openings(layout);
  for (const o of holes.filter((h) => h.rects)) {
    p.push(`<path d="M${openingOutline(o).map(([x, y]) => `${fmt(ox + x)},${fmt(oy + y)}`).join('L')}Z" stroke-width="0.4"/>`);
    p.push(cross(ox + o.x, oy + o.y, 6));
    p.push(`<text x="${fmt(ox + o.x)}" y="${fmt(oy + o.y + 3.5)}" font-size="2.6" font-family="sans-serif" fill="#000" stroke="none" text-anchor="middle">${fmt(o.w)} x ${fmt(o.h)}, ears to ${fmt(Math.max(...o.ears))}</text>`);
  }
  for (const o of holes.filter((h) => !h.rects)) {
    p.push(`<circle cx="${fmt(ox + o.x)}" cy="${fmt(oy + o.y)}" r="${o.d / 2}" stroke-width="0.4"/>`);
    p.push(cross(ox + o.x, oy + o.y, Math.min(6, o.d / 2 - 1)));
    if (!o.knob) p.push(`<text x="${fmt(ox + o.x)}" y="${fmt(oy + o.y + o.d / 2 + 3.5)}" font-size="2.6" font-family="sans-serif" fill="#000" stroke="none" text-anchor="middle">${fmt(o.d)}</text>`);
  }
  const sizes = [...new Set(holes.map((o) => (o.rects ? `${fmt(o.w)} x ${fmt(o.h)}` : fmt(o.d))))].join(', ');
  const hole = layout.mount === 'rear' && !layout.box ? 3.4 : 2.5;
  for (const s of screws) {
    p.push(`<circle cx="${fmt(ox + s.x)}" cy="${fmt(oy + s.y)}" r="${hole / 2}"/>`);
    p.push(cross(ox + s.x, oy + s.y, 3));
  }
  p.push('</g>');
  // scale check: 100 mm bar
  const sy = H - 12;
  p.push(`<g stroke="#000" stroke-width="0.3"><path d="M${M},${sy}H${M + 100}M${M},${sy - 2}V${sy + 2}M${M + 100},${sy - 2}V${sy + 2}"/></g>`);
  p.push(`<g font-family="sans-serif" fill="#000">`);
  p.push(`<text x="${M}" y="9" font-size="4.2" font-weight="bold">${esc(layout.name)}: drilling template</text>`);
  p.push(`<text x="${M}" y="15" font-size="3">Print at 100 %. Panel ${fmt(w)} x ${fmt(h)}, dashed. ${sizes ? `Device holes ${sizes}. ` : ''}`
    + `Screw holes: ${layout.mount === 'rear' ? '3.4 through, M3 from behind' : '2.5 pilot, countersunk 3 into the boat'}.</text>`);
  p.push(`<text x="${M + 104}" y="${sy + 1.2}" font-size="3">100 mm, measure to check the scale</text>`);
  p.push(`<text x="${M}" y="${H - 4}" font-size="2.6">helm-panel-generator, spec draft ${SPEC.draft}. Sizes are proposed and wait for test prints.</text>`);
  p.push('</g></svg>');
  return p.join('\n') + '\n';
}
