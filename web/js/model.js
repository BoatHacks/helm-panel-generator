// SPDX-License-Identifier: Apache-2.0
// Layout model for helm-panel-generator: sizes from the spec, validation, frame screws, frame splits,
// box sizes and the parts list. Pure functions, no DOM, so they run in node for the tests.
//
// Sizes in mm. Panel coordinates: origin at the top left corner of the tile area, x to the right,
// y downwards (as in the layout file, column and row from 0 at the top left).

export const SPEC = {
  draft: '0.15',
  U: 30,                // grid unit
  GAP: 0.4,             // between tiles
  TILE_T: 3.0,
  FRAME_T: 5.2,
  BEZEL: 8,             // width, also the outer corner radius
  BEZEL_LOW: 2.0,       // outer edge of the slope above the boat surface
  OPENING_D: 57.9,      // knob device opening in the frame and boat hole
  HOLE_D: 57.2,         // knob hole in the tile
  RING_D: 58.5,         // light ring outside
  GRIP_D: 45.8,         // knob grip
  PIN_IN: 5,            // pin centre in from both cell edges at the tile corners
  PIN_HEAD: 8.4,
  SCREW_HEAD: 6.0,      // front frame screw, countersunk 3
  NUT_F: 5.7,           // rear nut pocket across the flats
  NUT_OUT: 3.0,         // rear nut moved out from the bezel inner edge next to an opening
  NUT_WALL: 1.2,        // plastic kept between a nut pocket and a device opening
  WINDOW_D: 16,         // material-saving window in a free cell
  CUP_REACH: 16.4,      // cup behind the boat surface or box face
  CUP_R: 25.65,         // cup tube outside radius
  CABLE_ROOM: 15,       // behind the cup, along its axis
  BOX_WALL: 2.4,
  BOX_FRONT: 2.4,
  BOX_BASE: 3.0,
  BOX_EDGE: 3.5,        // kept clear at each end of a wall with a cable exit (rails, corners)
  // rail clamp (spec section 7): printed saddle on the box and a printed cap, 2 M5 bolts across the pipe
  RAIL_D: [22, 25, 38], // standard pipe sizes
  RAIL_D_MIN: 16, RAIL_D_MAX: 40,
  RAIL_RUBBER: 1.0,     // rubber strip in the groove, all round
  RAIL_LEN: 30,         // saddle and cap along the pipe
  RAIL_BOLT: 5,         // M5 bolt centre out from the groove edge
  RAIL_SIDE: 5,         // plastic outside the bolt
  RAIL_UNDER: 6,        // saddle under the groove, holds the M4 nuts for the screws from the box
  RAIL_CAP: 5,          // cap over the groove
  RAIL_GAP: 2,          // between saddle and cap, so the bolts pull the clamp tight
  RAIL_KEEP: 2,         // kept clear around the saddle on the box
};

export const KNOB_SIZES = [[2, 2], [2, 3], [3, 2], [3, 3]];
export const TYPES = ['knob', 'blank'];
export const LATER_TYPES = ['switch', 'socket'];   // section 6, after the MVP
export const FIXINGS = ['lock', 'm3'];
export const MOUNTS = ['front', 'rear'];
export const LABEL_STYLES = ['engraved', 'inlay'];
export const BOX_TYPES = ['wall', 'table'];
export const WALL_FIX = ['vhb', 'screws', 'strap'];
export const CABLE_AT = ['bottom', 'left', 'right', 'top', 'bottom-back', 'left-back', 'right-back', 'top-back'];
export const MAX_GRID = 24;

const TOP_KEYS = ['format', 'name', 'grid', 'fixing', 'mount', 'bed', 'elements', 'box'];
const EL_KEYS = ['type', 'at', 'size', 'label', 'fixing'];
const BOX_KEYS = ['type', 'angle', 'fix', 'extra_depth', 'cable', 'rail'];
export const RAIL_ON = ['back', 'bottom'];

export function defaultLayout() {
  return {
    format: 1,
    name: 'example',
    grid: [4, 2],
    fixing: 'lock',
    mount: 'front',
    bed: [220, 220],
    elements: [
      { type: 'knob', at: [0, 0], size: [2, 2] },
      { type: 'blank', at: [2, 0], size: [2, 2], label: { text: 'SPARE', style: 'engraved' } },
    ],
  };
}

export function defaultBox(type) {
  return type === 'wall'
    ? { type: 'wall', fix: 'vhb', extra_depth: 0, cable: [{ at: 'bottom-back', w: 5, h: 10 }] }
    : { type: 'table', angle: 25, extra_depth: 0, cable: [{ at: 'bottom-back', w: 5, h: 10 }] };
}

export function clone(o) { return JSON.parse(JSON.stringify(o)); }

const isInt = (v) => Number.isInteger(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isPair = (v, test) => Array.isArray(v) && v.length === 2 && test(v[0]) && test(v[1]);

// ---------- geometry ----------

export function panelSize(layout) {
  const [gw, gh] = layout.grid;
  return { w: gw * SPEC.U + 2 * SPEC.BEZEL, h: gh * SPEC.U + 2 * SPEC.BEZEL, tw: gw * SPEC.U, th: gh * SPEC.U };
}

/** Cell rectangle of an element in mm (no gap) and its centre. */
export function elementRect(el) {
  const x = el.at[0] * SPEC.U, y = el.at[1] * SPEC.U, w = el.size[0] * SPEC.U, h = el.size[1] * SPEC.U;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}

/** Pin (or peg) centres of a tile: 5 in from both cell edges at the four tile corners. */
export function pinCentres(el) {
  const r = elementRect(el), d = SPEC.PIN_IN;
  return [[r.x + d, r.y + d], [r.x + r.w - d, r.y + d], [r.x + d, r.y + r.h - d], [r.x + r.w - d, r.y + r.h - d]];
}

export function knobCentres(layout) {
  return layout.elements.filter((e) => e.type === 'knob' && validElementShape(e)).map((e) => {
    const r = elementRect(e); return [r.cx, r.cy];
  });
}

function validElementShape(e) {
  return e && isPair(e.at, isInt) && isPair(e.size, isInt) && e.size[0] > 0 && e.size[1] > 0;
}

/** Map from "c,r" to element index, for cells inside the grid. */
export function occupancy(layout) {
  const occ = new Map();
  layout.elements.forEach((e, i) => {
    if (!validElementShape(e)) return;
    for (let c = e.at[0]; c < e.at[0] + e.size[0]; c++) {
      for (let r = e.at[1]; r < e.at[1] + e.size[1]; r++) {
        const k = c + ',' + r;
        if (!occ.has(k)) occ.set(k, []);
        occ.get(k).push(i);
      }
    }
  });
  return occ;
}

export function freeCells(layout) {
  const occ = occupancy(layout), out = [];
  for (let r = 0; r < layout.grid[1]; r++) {
    for (let c = 0; c < layout.grid[0]; c++) if (!occ.has(c + ',' + r)) out.push([c, r]);
  }
  return out;
}

/** True if an element of this size fits at (c, r) without overlap (ignoring element `skip`). */
export function canPlace(layout, at, size, skip) {
  const [gw, gh] = layout.grid;
  if (at[0] < 0 || at[1] < 0 || at[0] + size[0] > gw || at[1] + size[1] > gh) return false;
  const occ = occupancy(layout);
  for (let c = at[0]; c < at[0] + size[0]; c++) {
    for (let r = at[1]; r < at[1] + size[1]; r++) {
      const hit = occ.get(c + ',' + r);
      if (hit && hit.some((i) => i !== skip)) return false;
    }
  }
  return true;
}

// ---------- frame screws (spec section 4) ----------

/** Places where a frame screw can go. kind 'front' sits under a tile, 'bezel' under the bezel (rear only). */
export function screwCandidates(layout) {
  const out = [];
  const add = (x, y, kind, where) => out.push({ x, y, kind, where });
  for (const [c, r] of freeCells(layout)) add((c + 0.5) * SPEC.U, (r + 0.5) * SPEC.U, 'front', 'free cell');
  layout.elements.forEach((e) => {
    if (!validElementShape(e)) return;
    const R = elementRect(e);
    if (e.type === 'blank') {
      for (let c = 0; c < e.size[0]; c++) {
        for (let r = 0; r < e.size[1]; r++) add(R.x + (c + 0.5) * SPEC.U, R.y + (r + 0.5) * SPEC.U, 'front', 'under a blank');
      }
    } else if (e.type === 'knob') {
      const [w, h] = e.size;
      if (w === 2 && h === 3) { add(R.cx, R.cy - 39, 'front', 'knob strip'); add(R.cx, R.cy + 39, 'front', 'knob strip'); }
      if (w === 3 && h === 2) { add(R.cx - 39, R.cy, 'front', 'knob strip'); add(R.cx + 39, R.cy, 'front', 'knob strip'); }
      if (w === 3 && h === 3) {
        add(R.cx, R.cy - 38, 'front', 'knob strip'); add(R.cx, R.cy + 38, 'front', 'knob strip');
        add(R.cx - 38, R.cy, 'front', 'knob strip'); add(R.cx + 38, R.cy, 'front', 'knob strip');
      }
    }
  });
  if (layout.mount === 'rear') {
    const { tw, th } = panelSize(layout);
    const knobs = knobCentres(layout);
    const clear = (x, y) => knobs.every(([kx, ky]) =>
      Math.hypot(x - kx, y - ky) - SPEC.OPENING_D / 2 - SPEC.NUT_F / 2 >= SPEC.NUT_WALL - 1e-6);
    const edge = (x, y, nx, ny) => {
      if (clear(x, y)) return add(x, y, 'bezel', 'bezel inner edge');
      const x2 = x + nx * SPEC.NUT_OUT, y2 = y + ny * SPEC.NUT_OUT;
      if (clear(x2, y2)) add(x2, y2, 'bezel', 'under the bezel, 3.0 out');
    };
    // along the border: the middle of a knob's edge (as on the tested 2x2 and 3x3 frames), else each cell middle
    const occ = occupancy(layout);
    const knobAt = (c, r) => (occ.get(c + ',' + r) || []).map((i) => layout.elements[i]).find((e) => e.type === 'knob');
    const done = new Set();
    const side = (cells, place) => {
      for (const [c, r] of cells) {
        const k = knobAt(c, r);
        if (k) {
          const id = layout.elements.indexOf(k) + place.name;
          if (done.has(id)) continue;
          done.add(id);
          const R = elementRect(k);
          place(R.cx, R.cy);
        } else place((c + 0.5) * SPEC.U, (r + 0.5) * SPEC.U);
      }
    };
    const cols = [...Array(layout.grid[0]).keys()], rows = [...Array(layout.grid[1]).keys()];
    side(cols.map((c) => [c, 0]), function top(x) { edge(x, 0, 0, -1); });
    side(cols.map((c) => [c, layout.grid[1] - 1]), function bottom(x) { edge(x, th, 0, 1); });
    side(rows.map((r) => [0, r]), function left(x, y) { edge(0, y, -1, 0); });
    side(rows.map((r) => [layout.grid[0] - 1, r]), function right(x, y) { edge(tw, y, 1, 0); });
  }
  return out;
}

/** Choose screws for one rectangle (a frame piece): the candidate nearest each corner, then spread out. */
function pickScrews(cands, rect, target) {
  const chosen = [];
  const left = cands.slice();
  const corners = [[rect.x0, rect.y0], [rect.x1, rect.y0], [rect.x0, rect.y1], [rect.x1, rect.y1]];
  for (const [cx, cy] of corners) {
    if (!left.length) break;
    let bi = 0, bd = Infinity;
    left.forEach((p, i) => { const d = Math.hypot(p.x - cx, p.y - cy); if (d < bd - 1e-9) { bd = d; bi = i; } });
    chosen.push(left.splice(bi, 1)[0]);
  }
  while (chosen.length < target && left.length) {
    let bi = 0, bd = -1;
    left.forEach((p, i) => {
      const d = Math.min(...chosen.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
      if (d > bd + 1e-9) { bd = d; bi = i; }
    });
    chosen.push(left.splice(bi, 1)[0]);
  }
  return chosen;
}

/** Frame screws per frame piece. Returns { screws, problems }. */
export function frameScrews(layout, pieces) {
  if (layout.box) return { screws: [], problems: [] };    // the frame is part of the box shell (spec section 7)
  const all = screwCandidates(layout);
  const screws = [], problems = [];
  const ps = pieces && pieces.length ? pieces : [wholePiece(layout)];
  ps.forEach((p, n) => {
    // a candidate on a split line belongs to the piece on its right / below
    const inside = all.filter((s) => s.x >= p.x0 - (p.x0 === 0 ? 9 : 0) && s.x < p.x1 + (p.x1 === panelSize(layout).tw ? 9 : 0)
      && s.y >= p.y0 - (p.y0 === 0 ? 9 : 0) && s.y < p.y1 + (p.y1 === panelSize(layout).th ? 9 : 0));
    const per = 2 * ((p.x1 - p.x0) + (p.y1 - p.y0));
    const target = Math.max(4, Math.ceil(per / 200));
    if (inside.length < 4) {
      const where = ps.length > 1 ? 'frame piece ' + (n + 1) : 'the frame';
      problems.push(layout.mount === 'front'
        ? `\`front\` finds ${inside.length} place${inside.length === 1 ? '' : 's'} for screws on ${where}, at least 4 are needed. Use \`rear\`, or leave a cell free or use a blank.`
        : `\`rear\` finds only ${inside.length} place${inside.length === 1 ? '' : 's'} for screws on ${where}, at least 4 are needed.`);
    }
    for (const s of pickScrews(inside, p, target)) screws.push(Object.assign({ piece: n }, s));
  });
  return { screws, problems };
}

function wholePiece(layout) {
  const { tw, th } = panelSize(layout);
  return { x0: 0, y0: 0, x1: tw, y1: th };
}

// ---------- frame splits (spec section 4) ----------

/** Grid lines (1 .. n-1) that no knob crosses, along one axis (0 = columns, 1 = rows). */
export function allowedCuts(layout, axis) {
  const n = layout.grid[axis], ok = [];
  for (let k = 1; k < n; k++) {
    const blocked = layout.elements.some((e) => e.type === 'knob' && validElementShape(e)
      && e.at[axis] < k && k < e.at[axis] + e.size[axis]);
    if (!blocked) ok.push(k);
  }
  return ok;
}

function cutAxis(n, cuts, limit) {
  // greedy: go as far as the bed allows each time; piece length in mm includes the bezel at the panel ends
  const len = (a, b) => (b - a) * SPEC.U + (a === 0 ? SPEC.BEZEL : 0) + (b === n ? SPEC.BEZEL : 0);
  // fewest pieces first, then the most even pieces (smallest longest piece), so no thin strip is left over
  const pts = [0, ...cuts, n];
  const best = new Map([[0, { count: 0, longest: 0, prev: -1 }]]);
  for (const b of pts.slice(1)) {
    for (const a of pts) {
      if (a >= b || !best.has(a) || len(a, b) > limit) continue;
      const p = best.get(a);
      const cand = { count: p.count + 1, longest: Math.max(p.longest, len(a, b)), prev: a };
      const cur = best.get(b);
      if (!cur || cand.count < cur.count || (cand.count === cur.count && cand.longest < cur.longest)) best.set(b, cand);
    }
  }
  if (!best.has(n)) return null;
  const out = [];
  for (let b = n; b > 0; b = best.get(b).prev) out.unshift([best.get(b).prev, b]);
  return out;
}

/** Frame pieces that fit the bed, splitting along grid lines that miss every device opening. */
export function framePieces(layout) {
  const [gw, gh] = layout.grid;
  const [bx, by] = layout.bed;
  const cx = allowedCuts(layout, 0), cy = allowedCuts(layout, 1);
  let best = null;
  for (const [lx, ly, turned] of [[bx, by, false], [by, bx, true]]) {
    const xs = cutAxis(gw, cx, lx), ys = cutAxis(gh, cy, ly);
    if (!xs || !ys) continue;
    if (!best || xs.length * ys.length < best.xs.length * best.ys.length) best = { xs, ys, turned };
  }
  if (!best) return { ok: false, pieces: [], cutsX: [], cutsY: [] };
  const pieces = [];
  for (const [r0, r1] of best.ys) {
    for (const [c0, c1] of best.xs) {
      const p = { x0: c0 * SPEC.U, x1: c1 * SPEC.U, y0: r0 * SPEC.U, y1: r1 * SPEC.U };
      p.w = p.x1 - p.x0 + (c0 === 0 ? SPEC.BEZEL : 0) + (c1 === gw ? SPEC.BEZEL : 0);
      p.h = p.y1 - p.y0 + (r0 === 0 ? SPEC.BEZEL : 0) + (r1 === gh ? SPEC.BEZEL : 0);
      p.turned = !(p.w <= bx && p.h <= by);   // lies turned by 90 degrees on the bed
      pieces.push(p);
    }
  }
  return {
    ok: true, pieces,
    cutsX: best.xs.slice(1).map(([a]) => a), cutsY: best.ys.slice(1).map(([a]) => a),
  };
}

// ---------- boxes (spec section 7) ----------

/** Main sizes of the box. Heights are above the table or the bulkhead, the base plate or back plate included. */
export function boxSizes(layout) {
  const box = layout.box;
  if (!box) return null;
  const { w: PW, h: PH, th } = panelSize(layout);
  const knobs = knobCentres(layout);
  const extra = isNum(box.extra_depth) ? box.extra_depth : 0;
  if (box.type === 'table') {
    const angle = isNum(box.angle) ? box.angle : 0;
    const a = angle * Math.PI / 180, CA = Math.cos(a), SA = Math.sin(a), HY = PH / 2;
    let cz = HY * SA + 8;                                   // keeps a low front wall even without devices
    for (const [, ky] of knobs) {
      const y = th / 2 - ky;                                // up the slope from the face centre
      cz = Math.max(cz, (SPEC.CUP_REACH + SPEC.CABLE_ROOM) * CA - y * SA,
        SPEC.CUP_REACH * CA + (SPEC.CUP_R - y) * SA + 2);
    }
    cz += extra;
    return {
      type: 'table', angle, cz, ca: CA, sa: SA,
      width: PW, depth: PH * CA,
      front: cz - HY * SA + SPEC.BOX_BASE, back: cz + HY * SA + SPEC.BOX_BASE,
      centre: cz + SPEC.BOX_BASE,
      tileFaceBack: cz + HY * SA + SPEC.BOX_BASE + (SPEC.TILE_T + SPEC.FRAME_T) * CA,
    };
  }
  const inner = Math.max(knobs.length ? SPEC.CUP_REACH + SPEC.CABLE_ROOM : 15, 15) + extra;
  const depth = inner + SPEC.BOX_FRONT + SPEC.BOX_BASE;
  return { type: 'wall', width: PW, height: PH, depth, total: depth + SPEC.TILE_T + SPEC.FRAME_T };
}

/**
 * Room for a cable exit. `at` names a box wall as seen from the front (bottom, left, right, top), `-back` puts the
 * exit at the back edge of that wall, open towards the edge where the plate slides in.
 * Table box: there is no top wall, and `bottom` is the back wall at the table, as on the tested 2x2 box
 * ("bottom-back", 5 x 10), where the base slides in under the cable. Proposed reading, to agree with Tobi.
 */
export function cableRoom(layout, at) {
  const b = boxSizes(layout);
  const { w: PW, h: PH } = panelSize(layout);
  const side = at.replace('-back', '');
  const across = (side === 'left' || side === 'right' ? PH : PW) - 2 * SPEC.BEZEL - 2 * SPEC.BOX_EDGE - 4;
  if (b.type === 'table') {
    if (side === 'top') return { len: 0, height: 0, none: 'a table box has no top wall' };
    if (side === 'bottom') return { len: across, height: b.back - SPEC.BOX_BASE - 4 };
    return { len: across * b.ca, height: b.front - SPEC.BOX_BASE - 2 };
  }
  return { len: across, height: b.depth - SPEC.BOX_FRONT - SPEC.BOX_BASE - 2 };
}

/** Sizes of the rail clamp for a pipe of diameter d. */
export function railClamp(d) {
  const r = d / 2 + SPEC.RAIL_RUBBER;                          // groove radius
  const width = 2 * (r + SPEC.RAIL_BOLT + SPEC.RAIL_SIDE);     // across the pipe
  const axis = SPEC.RAIL_UNDER + r;                            // pipe axis out from the box
  const stack = SPEC.RAIL_UNDER + 2 * r + SPEC.RAIL_CAP;       // saddle, gap and cap
  // hex head sunk 3.5 into the saddle underside, nyloc nut and washer on the cap, rounded up to 5
  const bolt = Math.ceil((stack - 3.5 + 6) / 5) * 5;
  return { d, r, length: SPEC.RAIL_LEN, width, axis, stack, bolt, bolts: [-(r + SPEC.RAIL_BOLT), r + SPEC.RAIL_BOLT] };
}

/** Names of the box faces a rail clamp can go on, as seen by the user. */
export function railFaceName(type, on) {
  if (type === 'table') return on === 'bottom' ? 'the base' : 'the back wall';
  return on === 'bottom' ? 'the bottom wall' : 'the back plate';
}

/**
 * Where the rail clamp sits. Face coordinates: u across the box (as the panel width, from the centre), v along the face.
 * Wall box back plate: v up from the panel centre. Wall box bottom wall: v out from the bulkhead.
 * Table box base: v to the back from the box centre. Table box back wall: v up from the base.
 * The pipe runs at `angle` from u towards v, counter-clockwise seen from outside: 0 side to side, 90 up and down
 * (front to back under a table box).
 * The saddle sits in the middle across, and in the middle of the free part along the face, past any cable exit
 * in that face. Returns the face, the saddle extent and whether it fits.
 */
export function railPlace(layout) {
  const box = layout.box, rail = box && box.rail;
  if (!rail) return null;
  const b = boxSizes(layout);
  const { w: PW, h: PH } = panelSize(layout);
  const c = railClamp(rail.d);
  const keep = SPEC.RAIL_KEEP, W = SPEC.BOX_WALL, R = SPEC.BEZEL;
  let uHalf, v0, v1;
  const exits = (box.cable || []).filter((x) => x && typeof x.at === 'string' && x.at.replace('-back', '') === 'bottom');
  const exitTop = exits.reduce((m, x) => Math.max(m, x.d !== undefined ? x.d : x.h || 0), 0);
  if (b.type === 'table') {
    if (rail.on === 'bottom') { uHalf = PW / 2 - 9 - keep; v0 = -b.depth / 2 + 6; v1 = b.depth / 2 - keep; }
    else { uHalf = PW / 2 - R - keep; v0 = exitTop ? exitTop + keep : keep; v1 = b.back - SPEC.BOX_BASE - 4; }
  } else if (rail.on === 'bottom') {
    uHalf = PW / 2 - R - keep; v0 = (exitTop ? exitTop : SPEC.BOX_BASE) + keep; v1 = b.depth - keep;
  } else {
    uHalf = PW / 2 - W - keep; v0 = -PH / 2 + W + keep; v1 = PH / 2 - W - keep;
  }
  const a = (rail.angle || 0) * Math.PI / 180, ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));
  const exU = c.length * ca + c.width * sa, exV = c.length * sa + c.width * ca;
  const room = [2 * uHalf, v1 - v0];
  return {
    face: railFaceName(b.type, rail.on), on: rail.on, angle: rail.angle || 0, clamp: c,
    u: 0, v: (v0 + v1) / 2, exU, exV, room,
    fits: exU <= room[0] + 1e-9 && exV <= room[1] + 1e-9, blockedBy: exitTop ? exits.length : 0,
  };
}

/** Pipe angles at which the rail clamp fits, as ranges like "0 to 20". */
export function railAngles(layout) {
  const l = clone(layout), ranges = [];
  let start = null;
  for (let a = 0; a <= 180; a++) {
    l.box.rail.angle = a % 180;
    const fits = a < 180 && railPlace(l).fits;
    if (fits && start === null) start = a;
    if (!fits && start !== null) { ranges.push(start === a - 1 ? String(start) : `${start} to ${a - 1}`); start = null; }
  }
  return ranges;
}

// ---------- validation (spec section 8) ----------

/**
 * Check a layout. Returns a list of { level: 'error' | 'warn', text, el? }.
 * Mirrors the messages the generator stops with, so the file the app writes is one the script accepts.
 */
export function validate(layout) {
  const out = [];
  const err = (text, el) => out.push({ level: 'error', text, el });
  const warn = (text, el) => out.push({ level: 'warn', text, el });
  if (!layout || typeof layout !== 'object' || Array.isArray(layout)) { err('The file is not a layout object.'); return out; }
  for (const k of Object.keys(layout)) if (!TOP_KEYS.includes(k)) err(`Unknown setting \`${k}\`.`);
  if (layout.format !== 1) err(`Unknown format \`${JSON.stringify(layout.format)}\`, this app writes format 1.`);
  if (typeof layout.name !== 'string' || !layout.name.trim()) err('The layout needs a name.');
  if (!isPair(layout.grid, isInt) || layout.grid[0] < 1 || layout.grid[1] < 1 || layout.grid[0] > MAX_GRID || layout.grid[1] > MAX_GRID) {
    err(`\`grid\` must be two whole numbers from 1 to ${MAX_GRID}.`); return out;
  }
  if (!FIXINGS.includes(layout.fixing)) err(`Unknown \`fixing\` \`${layout.fixing}\`, use lock or m3.`);
  if (!MOUNTS.includes(layout.mount)) err(`Unknown \`mount\` \`${layout.mount}\`, use front or rear.`);
  if (!isPair(layout.bed, isNum) || layout.bed[0] < 50 || layout.bed[1] < 50) err('`bed` must be two sizes of at least 50 mm.');
  if (!Array.isArray(layout.elements)) { err('`elements` must be a list.'); return out; }

  const [gw, gh] = layout.grid;
  layout.elements.forEach((e, i) => {
    const n = `Element ${i + 1}`;
    if (!e || typeof e !== 'object') { err(`${n} is not an object.`, i); return; }
    for (const k of Object.keys(e)) if (!EL_KEYS.includes(k)) err(`${n}: unknown setting \`${k}\`.`, i);
    if (LATER_TYPES.includes(e.type)) err(`${n}: \`${e.type}\` comes after the MVP and is not in the generator yet.`, i);
    else if (!TYPES.includes(e.type)) err(`${n}: unknown type \`${e.type}\`.`, i);
    if (!validElementShape(e)) { err(`${n}: \`at\` and \`size\` must be whole numbers, size at least 1.`, i); return; }
    if (e.type === 'knob' && !KNOB_SIZES.some(([w, h]) => w === e.size[0] && h === e.size[1])) {
      err(`${n}: a knob is 2x2, 2x3, 3x2 or 3x3, not ${e.size[0]}x${e.size[1]}.`, i);
    }
    if (e.at[0] < 0 || e.at[1] < 0 || e.at[0] + e.size[0] > gw || e.at[1] + e.size[1] > gh) err(`${n} leaves the grid.`, i);
    if (e.fixing !== undefined) {
      if (e.fixing !== 'peg') err(`${n}: an element can only set \`"fixing": "peg"\`.`, i);
      else if (layout.fixing !== 'lock') err(`${n}: peg tiles only work on a \`lock\` panel.`, i);
    }
    if (e.label !== undefined) {
      const l = e.label;
      if (!l || typeof l !== 'object' || typeof l.text !== 'string') err(`${n}: a label needs a text.`, i);
      else {
        if (!LABEL_STYLES.includes(l.style)) err(`${n}: label style is engraved or inlay.`, i);
        if (!l.text.trim()) warn(`${n}: the label is empty.`, i);
        if (l.text.length > 2 * e.size[0] * 4) warn(`${n}: the label may be too long for the tile.`, i);
        if (e.type === 'knob') warn(`${n}: labels on knob tiles have no agreed place yet.`, i);
      }
    }
  });
  const seen = new Set();
  for (const [cell, list] of occupancy(layout)) {
    if (list.length > 1) {
      const key = list.join(',');
      if (!seen.has(key)) { seen.add(key); err(`Elements ${list.map((i) => i + 1).join(' and ')} overlap at column ${cell.split(',')[0]}, row ${cell.split(',')[1]}.`, list[list.length - 1]); }
    }
  }
  if (out.some((m) => m.level === 'error')) return out;

  // knobs side by side: 2.1 rib between boat holes
  const knobs = knobCentres(layout);
  for (let i = 0; i < knobs.length; i++) {
    for (let j = i + 1; j < knobs.length; j++) {
      const d = Math.hypot(knobs[i][0] - knobs[j][0], knobs[i][1] - knobs[j][1]);
      if (d - SPEC.OPENING_D < 3) warn(`Two knobs leave only ${(d - SPEC.OPENING_D).toFixed(1)} between their boat holes (open point 2). One long hole may be better there.`);
    }
  }

  const split = framePieces(layout);
  if (layout.box && (!split.ok || split.pieces.length > 1)) err(`A box shell is printed in one piece with its frame, so the panel must fit the bed of ${layout.bed[0]} x ${layout.bed[1]}.`);
  else if (!split.ok) err(`The frame does not fit the bed of ${layout.bed[0]} x ${layout.bed[1]} without a split through a device opening.`);
  else {
    if (split.pieces.length > 1) warn(`The frame is split into ${split.pieces.length} pieces. The joint between pieces is still open (open point 5).`);
    const { problems } = frameScrews(layout, split.pieces);
    problems.forEach((p) => err(p));
  }
  if (!layout.elements.length) warn('The panel has no elements yet.');

  if (layout.box !== undefined) {
    const b = layout.box;
    if (!b || typeof b !== 'object') { err('`box` must be an object.'); return out; }
    for (const k of Object.keys(b)) if (!BOX_KEYS.includes(k)) err(`Box: unknown setting \`${k}\`.`);
    if (!BOX_TYPES.includes(b.type)) { err(`Box: unknown type \`${b.type}\`, use wall or table.`); return out; }
    if (b.type === 'table') {
      if (!isNum(b.angle) || b.angle < 0 || b.angle > 60) err('Box: the angle must be from 0 to 60 degrees.');
      if (b.fix !== undefined) err('Box: `fix` is for wall boxes.');
    } else {
      if (b.rail !== undefined && b.fix !== undefined) err('Box: a wall box on a rail clamp has no `fix`.');
      else if (b.rail === undefined && !WALL_FIX.includes(b.fix)) err('Box: a wall box is fixed with vhb, screws or strap, or has a `rail` clamp.');
      if (b.angle !== undefined) err('Box: `angle` is for table boxes.');
    }
    let railOk = false;
    if (b.rail !== undefined) {
      const r = b.rail;
      if (!r || typeof r !== 'object' || Array.isArray(r)) err('Box: `rail` must be an object.');
      else {
        const before = out.length;
        for (const k of Object.keys(r)) if (!['d', 'on', 'angle'].includes(k)) err(`Rail clamp: unknown setting \`${k}\`.`);
        if (!isNum(r.d) || r.d < SPEC.RAIL_D_MIN || r.d > SPEC.RAIL_D_MAX) err(`Rail clamp: the pipe diameter \`d\` must be from ${SPEC.RAIL_D_MIN} to ${SPEC.RAIL_D_MAX}.`);
        if (!RAIL_ON.includes(r.on)) err('Rail clamp: `on` is back or bottom.');
        if (r.angle !== undefined && (!isNum(r.angle) || r.angle < 0 || r.angle >= 180)) err('Rail clamp: the pipe `angle` must be from 0 to under 180 degrees.');
        railOk = out.length === before;
        if (railOk && !SPEC.RAIL_D.includes(r.d)) warn(`Rail clamp: ${r.d} is not one of the standard pipe sizes (${SPEC.RAIL_D.join(', ')}). Measure the pipe.`);
      }
    }
    if (b.extra_depth !== undefined && (!isNum(b.extra_depth) || b.extra_depth < 0 || b.extra_depth > 200)) err('Box: `extra_depth` must be from 0 to 200.');
    if (b.cable !== undefined) {
      if (!Array.isArray(b.cable)) err('Box: `cable` must be a list.');
      else if (!out.some((m) => m.level === 'error')) {
        b.cable.forEach((c, i) => {
          const n = `Cable exit ${i + 1}`;
          if (!c || !CABLE_AT.includes(c.at)) { err(`${n}: unknown place \`${c && c.at}\`.`); return; }
          for (const k of Object.keys(c)) if (!['at', 'w', 'h', 'd'].includes(k)) err(`${n}: unknown setting \`${k}\`.`);
          const round = c.d !== undefined;
          if (round ? (!isNum(c.d) || c.d <= 0 || c.w !== undefined || c.h !== undefined)
            : (!isNum(c.w) || !isNum(c.h) || c.w <= 0 || c.h <= 0)) { err(`${n}: give \`w\` and \`h\`, or \`d\` for a round hole.`); return; }
          const room = cableRoom(layout, c.at);
          if (room.none) { err(`${n}: ${room.none}.`); return; }
          const w = round ? c.d : c.w, h = round ? c.d : c.h;
          if (w > room.len) err(`${n} is ${w} wide, the wall has room for ${room.len.toFixed(0)}.`);
          if (h > room.height) err(`${n} is ${h} high, the wall has room for ${room.height.toFixed(0)}.`);
        });
      }
    }
    if (railOk && !out.some((m) => m.level === 'error')) {
      const p = railPlace(layout);
      if (!p.fits) {
        const ok = railAngles(layout);
        err(`Rail clamp: the saddle for a ${b.rail.d} pipe at ${p.angle}° needs ${fmt(p.exU)} x ${fmt(p.exV)} on ${p.face}, there is room for ${fmt(Math.max(p.room[0], 0))} x ${fmt(Math.max(p.room[1], 0))}`
          + (p.blockedBy ? ' next to the cable exit' : '') + '. '
          + (ok.length ? `It fits at ${ok.join(', ')} degrees.` : 'It fits at no angle there.')
          + (p.blockedBy ? ' Moving the cable exit to a side wall gives more room.' : '')
          + ((b.type === 'wall') === (b.rail.on === 'bottom') ? ' More `extra_depth` makes this face larger too.' : ''));
      }
    }
    if (b.type === 'table' && b.angle > 45) warn('Box: above 45 degrees the panel leans back a lot, check that it does not tip when the knob is pressed.');
  }
  return out;
}

// ---------- file ----------

/** Layout in the order of the spec example, without empty optional settings. */
export function toFileObject(layout) {
  const o = { format: 1, name: layout.name, grid: layout.grid, fixing: layout.fixing, mount: layout.mount, bed: layout.bed };
  o.elements = layout.elements.map((e) => {
    const x = { type: e.type, at: e.at, size: e.size };
    if (e.label) x.label = { text: e.label.text, style: e.label.style };
    if (e.fixing) x.fixing = e.fixing;
    return x;
  });
  if (layout.box) {
    const b = layout.box, x = { type: b.type };
    if (b.type === 'table') x.angle = b.angle; else if (!b.rail) x.fix = b.fix;
    x.extra_depth = b.extra_depth || 0;
    if (b.cable && b.cable.length) x.cable = b.cable.map((c) => (c.d !== undefined ? { at: c.at, d: c.d } : { at: c.at, w: c.w, h: c.h }));
    if (b.rail) x.rail = { d: b.rail.d, on: b.rail.on, angle: b.rail.angle || 0 };
    o.box = x;
  }
  return o;
}

function inline(v) {
  if (Array.isArray(v)) return '[' + v.map(inline).join(', ') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).map((k) => JSON.stringify(k) + ': ' + inline(v[k])).join(', ') + '}';
  return JSON.stringify(v);
}

/** JSON text with short arrays on one line, as in the spec example. */
export function toJSON(layout) {
  const o = toFileObject(layout);
  const lines = ['{'];
  const keys = Object.keys(o);
  keys.forEach((k, i) => {
    const comma = i < keys.length - 1 ? ',' : '';
    if (k === 'elements') {
      lines.push('  "elements": [');
      o.elements.forEach((e, j) => lines.push('    ' + inline(e) + (j < o.elements.length - 1 ? ',' : '')));
      lines.push('  ]' + comma);
    } else {
      lines.push(`  ${JSON.stringify(k)}: ${inline(o[k])}${comma}`);
    }
  });
  lines.push('}');
  return lines.join('\n') + '\n';
}

/** Read layout text. Returns { layout } or { error }. Validation is separate. */
export function parseLayout(text) {
  let o;
  try { o = JSON.parse(text); } catch (e) { return { error: 'The file is not valid JSON: ' + e.message }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { error: 'The file is not a layout object.' };
  if (o.format !== 1) return { error: `Unknown format ${JSON.stringify(o.format)}, this app reads format 1.` };
  return { layout: o };
}

// ---------- parts list (spec section 9) ----------

export function tileKey(e, fixing) {
  const peg = e.fixing === 'peg' ? ' peg' : '';
  const label = e.label && e.label.text ? ` "${e.label.text}" ${e.label.style}` : '';
  return `${e.type} ${e.size[0]}x${e.size[1]}${peg}${label}` + (fixing === 'm3' ? ' m3' : '');
}

export function partsList(layout) {
  const rows = [];
  const add = (group, part, count, note) => rows.push({ group, part, count, note });
  const tiles = new Map();
  layout.elements.forEach((e) => {
    const k = tileKey(e, layout.fixing);
    tiles.set(k, (tiles.get(k) || 0) + 1);
  });
  for (const [k, n] of tiles) add('print', 'tile ' + k.replace(/ m3$/, ''), n, 'face down');
  const split = framePieces(layout);
  if (split.ok && !layout.box) {
    split.pieces.forEach((p, i) => add('print', split.pieces.length > 1 ? `frame piece ${i + 1}, ${fmt(p.w)} x ${fmt(p.h)}` : `frame ${fmt(p.w)} x ${fmt(p.h)}`, 1, 'back down'));
  }
  const knobs = layout.elements.filter((e) => e.type === 'knob').length;
  if (knobs) add('print', 'cup with light ring (case.py, signalk-rotary-knob)', knobs, 'as for the case');
  const pinned = layout.fixing === 'lock' ? layout.elements.filter((e) => e.fixing !== 'peg').length * 4 : 0;
  if (pinned) add('print', 'quarter-turn pin', pinned, 'upright on the tip, brim, filled, slow');
  const inlays = layout.elements.filter((e) => e.label && e.label.style === 'inlay' && e.label.text.trim()).length;
  if (inlays) add('print', 'label inlay, second colour', inlays, 'face down');
  if (layout.fixing === 'm3') {
    const n = layout.elements.length * 4;
    if (n) { add('buy', 'M3x8 countersunk screw (tile)', n, ''); add('buy', 'M3 hex nut (tile)', n, ''); }
  }
  const { screws } = frameScrews(layout, split.ok ? split.pieces : null);
  if (layout.box) {
    add('print', 'box shell with the frame', 1, 'standing on its open side, no supports');
    add('print', layout.box.type === 'table' ? 'box base, slides in from the back and clicks' : 'box back plate, the shell slides down onto it', 1, 'flat side down');
    const rail = layout.box.rail;
    if (rail) {
      const c = railClamp(rail.d);
      const face = railFaceName(layout.box.type, rail.on);
      add('print', `rail clamp saddle for a ${rail.d} pipe`, 1, 'flat side down, groove up');
      add('print', `rail clamp cap for a ${rail.d} pipe`, 1, 'flat side down, groove up');
      add('buy', `M5x${c.bolt} hex bolt (clamp, head sunk in the saddle)`, 2, '');
      add('buy', 'M5 nyloc nut and washer (clamp, on the cap)', 2, '');
      add('buy', `M4x8 countersunk screw (saddle onto ${face}, from inside)`, 2, '');
      add('buy', 'M4 hex nut (in the saddle)', 2, '');
      add('buy', `rubber strip 1 thick, ${SPEC.RAIL_LEN} wide (in the clamp)`, 1, `about ${Math.ceil(Math.PI * rail.d + 10)} long`);
    } else if (layout.box.type === 'wall') {
      const f = layout.box.fix;
      add('buy', f === 'vhb' ? 'VHB adhesive pad for the back plate' : f === 'screws' ? 'small screws for the back plate, from the bulkhead' : 'strap or hose clamp', f === 'strap' ? 1 : 4, '');
    }
  } else if (screws.length) {
    if (layout.mount === 'front') add('buy', 'countersunk 3 mm screw, head up to 6.0 (frame into the boat)', screws.length, 'length from the boat surface');
    else { add('buy', 'M3 screw from behind the boat surface', screws.length, 'length from the boat surface + 4'); add('buy', 'M3 hex nut (frame)', screws.length, ''); }
  }
  return rows;
}

export function partsText(layout) {
  const rows = partsList(layout);
  const lines = [`helm-panel-generator parts for "${layout.name}" (spec draft ${SPEC.draft})`, ''];
  for (const g of ['print', 'buy']) {
    const r = rows.filter((x) => x.group === g);
    if (!r.length) continue;
    lines.push(g === 'print' ? 'Print' : 'Buy');
    for (const x of r) lines.push(`  ${String(x.count).padStart(3)}  ${x.part}${x.note ? '  (' + x.note + ')' : ''}`);
    lines.push('');
  }
  return lines.join('\n');
}

export function fmt(v) {
  return (Math.round(v * 10) / 10).toString();
}
