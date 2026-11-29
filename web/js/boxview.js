// SPDX-License-Identifier: Apache-2.0
// Side view of the box with its main sizes, seen from the right. Table box: the user on the left.
// The shell (with the frame) in one colour, the sliding base or back plate in the other.
import { SPEC, panelSize, knobCentres, boxSizes, railPlace, fmt } from './model.js';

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
  const rail = railPlace(layout);
  let minX, maxX, maxZ, minZ;
  if (b.type === 'table') {
    const HY = PH / 2, CA = b.ca, SA = b.sa, BT = SPEC.BOX_BASE;
    const t = [CA, SA], n = [-SA, CA];
    const at = (y, z) => [t[0] * y + n[0] * z, b.cz + t[1] * y + n[1] * z];
    const fx = -HY * CA, bx = HY * CA;
    if (!rail) o.push(`<line class="bv-ground" x1="${fmt(fx - 12)}" y1="${fmt(BT)}" x2="${fmt(bx + 12)}" y2="${fmt(BT)}"/>`);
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
    const behind = rail && rail.on === 'back' ? rail.clamp.stack : 0;   // the back height goes past the clamp
    o.push(text(bx + behind + 2, (b.back - BT) / 2, fmt(b.back), 'start'));
    const under = rail && rail.on === 'bottom' ? rail.clamp.stack : 0;   // the size text goes below the clamp
    o.push(text(0, -BT - under - 7, `${fmt(b.depth)} deep, ${b.angle}°`));
    minX = fx - 22; maxX = bx + 22; minZ = -BT - 12;
    if (rail) {
      const c = rail.clamp;
      if (rail.on === 'bottom') {
        o.push(...railDraw(rail, (v, out) => [v, -BT - out], minX, maxX));
        minZ = Math.min(minZ, -BT - c.stack - 12);
      } else {
        o.push(...railDraw(rail, (v, out) => [bx + out, v], minZ, maxZ));
        maxX = Math.max(maxX, bx + c.stack + 14);
      }
    }
  } else {
    // wall box: bulkhead on the left, the user on the right
    const D = b.depth, HY = PH / 2;
    if (!rail) o.push(`<line class="bv-ground" x1="0" y1="${fmt(-HY - 12)}" x2="0" y2="${fmt(HY + 12)}"/>`);
    o.push(poly([[0, -HY], [D, -HY], [D, HY], [0, HY]], 'bv-shell'));
    o.push(poly([[0, -HY], [SPEC.BOX_BASE, -HY], [SPEC.BOX_BASE, HY], [0, HY]], 'bv-panel'));
    o.push(poly([[D, -HY], [D + SPEC.BEZEL_LOW, -HY], [D + PANEL, -HY + SPEC.BEZEL], [D + PANEL, HY - SPEC.BEZEL], [D + SPEC.BEZEL_LOW, HY], [D, HY]], 'bv-shell'));
    for (const y of knobs) {
      o.push(poly([[D - SPEC.CUP_REACH, y - SPEC.CUP_R], [D, y - SPEC.CUP_R], [D, y + SPEC.CUP_R], [D - SPEC.CUP_REACH, y + SPEC.CUP_R]], 'bv-cup'));
      o.push(poly([[D + PANEL, y - SPEC.GRIP_D / 2], [D + PANEL + 18, y - SPEC.GRIP_D / 2], [D + PANEL + 18, y + SPEC.GRIP_D / 2], [D + PANEL, y + SPEC.GRIP_D / 2]], 'bv-cup'));
    }
    const under = rail && rail.on === 'bottom' ? rail.clamp.stack : 0;
    o.push(text(D / 2, -HY - under - 7, `${fmt(D)} deep, ${fmt(b.total)} to the tile face`));
    minX = -16; maxX = D + PANEL + 26; maxZ = HY + 10; minZ = -HY - 14;
    if (rail) {
      const c = rail.clamp;
      if (rail.on === 'bottom') {
        o.push(...railDraw(rail, (v, out) => [v, -HY - out], minX, maxX));
        minZ = Math.min(minZ, -HY - c.stack - 12);
      } else {
        o.push(...railDraw(rail, (v, out) => [-out, v], minZ, maxZ));
        minX = Math.min(minX, -c.stack - 4);
      }
    }
  }
  return { svg: o.join(''), viewBox: `${fmt(minX)} ${fmt(-maxZ)} ${fmt(maxX - minX)} ${fmt(maxZ - minZ)}` };
}

/**
 * Rail clamp in the side view. at(v, out) gives the view point for v along the face (in the view plane) and out
 * from the face. The pipe shows as a circle when it runs side to side, else as a band across the view.
 */
function railDraw(rail, at, lo, hi) {
  const c = rail.clamp, h = rail.exV / 2, v = rail.v;
  const o = [poly([at(v - h, 0), at(v + h, 0), at(v + h, c.stack), at(v - h, c.stack)], 'bv-rail')];
  const s = Math.abs(Math.sin(rail.angle * Math.PI / 180));
  if (s < 0.05) {
    const [x, z] = at(v, c.axis);
    o.push(`<circle class="bv-pipe" cx="${fmt(x)}" cy="${fmt(-z)}" r="${fmt(c.d / 2)}"/>`);
  } else {
    o.push(poly([at(lo, c.axis - c.d / 2), at(hi, c.axis - c.d / 2), at(hi, c.axis + c.d / 2), at(lo, c.axis + c.d / 2)], 'bv-pipe'));
  }
  return o;
}
