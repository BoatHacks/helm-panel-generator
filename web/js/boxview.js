// SPDX-License-Identifier: Apache-2.0
// Side view of the box with its main sizes, seen from the right. Table box: the user on the left.
// The shell (with the frame) in one colour, the sliding base or back plate in the other.
import { SPEC, panelSize, knobCentres, boxSizes, fmt } from './model.js';

const PANEL = SPEC.TILE_T + SPEC.FRAME_T;

function poly(pts, cls) {
  return `<polygon class="${cls}" points="${pts.map(([x, z]) => fmt(x) + ',' + fmt(-z)).join(' ')}"/>`;
}
function text(x, z, s, anchor) {
  return `<text class="bv-text" x="${fmt(x)}" y="${fmt(-z)}" text-anchor="${anchor || 'middle'}">${s}</text>`;
}

/** SVG content and viewBox for the box side view, or null without a box. */
export function boxView(layout) {
  const b = boxSizes(layout);
  if (!b) return null;
  const { h: PH, th } = panelSize(layout);
  const knobs = knobCentres(layout).map(([, y]) => th / 2 - y);
  const o = [];
  let minX, maxX, maxZ;
  if (b.type === 'table') {
    const HY = PH / 2, CA = b.ca, SA = b.sa, BT = SPEC.BOX_BASE;
    const t = [CA, SA], n = [-SA, CA];
    const at = (y, z) => [t[0] * y + n[0] * z, b.cz + t[1] * y + n[1] * z];
    const fx = -HY * CA, bx = HY * CA;
    o.push(`<line class="bv-ground" x1="${fmt(fx - 12)}" y1="${fmt(BT)}" x2="${fmt(bx + 12)}" y2="${fmt(BT)}"/>`);
    o.push(poly([[fx, -BT], [bx, -BT], [bx, 0], [fx, 0]], 'bv-panel'));
    o.push(poly([[fx, 0], at(-HY, 0), at(HY, 0), [bx, 0]], 'bv-shell'));
    o.push(poly([at(-HY, 0), at(HY, 0), at(HY, SPEC.BEZEL_LOW), at(HY - SPEC.BEZEL, PANEL), at(-HY + SPEC.BEZEL, PANEL), at(-HY, SPEC.BEZEL_LOW)], 'bv-shell'));
    for (const y of knobs) {
      o.push(poly([at(y - SPEC.CUP_R, 0), at(y + SPEC.CUP_R, 0), at(y + SPEC.CUP_R, -SPEC.CUP_REACH), at(y - SPEC.CUP_R, -SPEC.CUP_REACH)], 'bv-cup'));
      o.push(poly([at(y - SPEC.GRIP_D / 2, PANEL), at(y + SPEC.GRIP_D / 2, PANEL), at(y + SPEC.GRIP_D / 2, PANEL + 18), at(y - SPEC.GRIP_D / 2, PANEL + 18)], 'bv-cup'));
    }
    const top = at(HY, 0);
    maxZ = Math.max(top[1], at(0, PANEL + 18)[1]) + 10;
    o.push(text(fx - 2, (b.front - BT) / 2, fmt(b.front), 'end'));
    o.push(text(bx + 2, (b.back - BT) / 2, fmt(b.back), 'start'));
    o.push(text(0, -BT - 7, `${fmt(b.depth)} deep, ${b.angle}°`));
    minX = fx - 22; maxX = bx + 22;
  } else {
    // wall box: bulkhead on the left, the user on the right
    const D = b.depth, HY = PH / 2;
    o.push(`<line class="bv-ground" x1="0" y1="${fmt(-HY - 12)}" x2="0" y2="${fmt(HY + 12)}"/>`);
    o.push(poly([[0, -HY], [D, -HY], [D, HY], [0, HY]], 'bv-shell'));
    o.push(poly([[0, -HY], [SPEC.BOX_BASE, -HY], [SPEC.BOX_BASE, HY], [0, HY]], 'bv-panel'));
    o.push(poly([[D, -HY], [D + SPEC.BEZEL_LOW, -HY], [D + PANEL, -HY + SPEC.BEZEL], [D + PANEL, HY - SPEC.BEZEL], [D + SPEC.BEZEL_LOW, HY], [D, HY]], 'bv-shell'));
    for (const y of knobs) {
      o.push(poly([[D - SPEC.CUP_REACH, y - SPEC.CUP_R], [D, y - SPEC.CUP_R], [D, y + SPEC.CUP_R], [D - SPEC.CUP_REACH, y + SPEC.CUP_R]], 'bv-cup'));
      o.push(poly([[D + PANEL, y - SPEC.GRIP_D / 2], [D + PANEL + 18, y - SPEC.GRIP_D / 2], [D + PANEL + 18, y + SPEC.GRIP_D / 2], [D + PANEL, y + SPEC.GRIP_D / 2]], 'bv-cup'));
    }
    o.push(text(D / 2, -HY - 7, `${fmt(D)} deep, ${fmt(b.total)} to the tile face`));
    minX = -16; maxX = D + PANEL + 26; maxZ = HY + 10;
    return { svg: o.join(''), viewBox: `${fmt(minX)} ${fmt(-maxZ)} ${fmt(maxX - minX)} ${fmt(2 * maxZ + 4)}` };
  }
  return { svg: o.join(''), viewBox: `${fmt(minX)} ${fmt(-maxZ)} ${fmt(maxX - minX)} ${fmt(maxZ + SPEC.BOX_BASE + 12)}` };
}
