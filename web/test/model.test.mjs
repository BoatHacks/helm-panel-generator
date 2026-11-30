// SPDX-License-Identifier: Apache-2.0
// Run with: node --test web/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../js/model.js';
import { encodeLayout, decodeLayout, slug, parseNumber } from '../js/util.js';
import { drillingTemplate } from '../js/template.js';

const L = () => m.defaultLayout();
const errors = (l) => m.validate(l).filter((x) => x.level === 'error').map((x) => x.text);
const knob2x2Box = () => Object.assign(L(), { grid: [2, 2], mount: 'rear', elements: [{ type: 'knob', at: [0, 0], size: [2, 2] }], box: m.defaultBox('table') });

test('the spec example is valid', () => {
  assert.deepEqual(errors(L()), []);
});

test('the layout file keeps the order and format of the spec example', () => {
  const t = m.toJSON(L());
  assert.match(t, /^\{\n {2}"format": 1,\n {2}"name": "example",\n {2}"grid": \[4, 2\],/);
  assert.match(t, /\{"type": "knob", "at": \[0, 0\], "size": \[2, 2\]\},/);
  assert.deepEqual(JSON.parse(t), m.toFileObject(L()));
});

test('overlap, leaving the grid and knob sizes are errors', () => {
  const a = L(); a.elements[1].at = [1, 0];
  assert.ok(errors(a).some((e) => /overlap/.test(e)));
  const b = L(); b.elements[1].at = [3, 0];
  assert.ok(errors(b).some((e) => /leaves the grid/.test(e)));
  const c = L(); c.elements[0].size = [2, 4]; c.grid = [4, 4];
  assert.ok(errors(c).some((e) => /2x2, 2x3, 3x2 or 3x3/.test(e)));
});

test('unknown settings and types are errors', () => {
  const a = L(); a.colour = 'red';
  assert.ok(errors(a).some((e) => /Unknown setting `colour`/.test(e)));
  const b = L(); b.elements[1].type = 'gauge';
  assert.ok(errors(b).some((e) => /unknown type `gauge`/.test(e)));
  const c = L(); c.format = 2;
  assert.ok(errors(c).some((e) => /format/.test(e)));
});

test('peg tiles only on lock panels', () => {
  const a = L(); a.elements[0].fixing = 'peg';
  assert.deepEqual(errors(a), []);
  a.fixing = 'm3';
  assert.ok(errors(a).some((e) => /peg tiles only work on a `lock` panel/.test(e)));
});

test('front screws: none under a 2x2 knob, so a lone 2x2 knob needs rear', () => {
  const a = Object.assign(L(), { grid: [2, 2], elements: [{ type: 'knob', at: [0, 0], size: [2, 2] }] });
  assert.ok(errors(a).some((e) => /`front` finds 0 places/.test(e)));
  a.mount = 'rear';
  assert.deepEqual(errors(a), []);
});

test('a box panel has no frame screws, and its shell must fit the bed in one piece', () => {
  assert.deepEqual(m.frameScrews(knob2x2Box()).screws, []);
  const big = Object.assign(knob2x2Box(), { bed: [70, 70] });
  assert.ok(errors(big).some((e) => /box shell is printed in one piece/.test(e)));
});

test('rear nuts of a 2x2 knob sit 3.0 out from the bezel inner edge, as on the test piece', () => {
  const s = m.frameScrews(Object.assign(knob2x2Box(), { box: undefined })).screws.map((x) => [x.x - 30, 30 - x.y]).sort();
  assert.deepEqual(s, [[-33, 0], [0, -33], [0, 33], [33, 0]].sort());
});

test('rear nuts of a 3x3 knob sit on the bezel inner edge, as on the test piece', () => {
  const l = Object.assign(L(), { grid: [3, 3], mount: 'rear', elements: [{ type: 'knob', at: [0, 0], size: [3, 3] }] });
  const s = m.screwCandidates(l).filter((x) => x.kind === 'bezel').map((x) => [x.x - 45, 45 - x.y]);
  assert.ok(s.some(([x, y]) => x === 45 && y === 0));
  assert.ok(s.some(([x, y]) => x === -45 && y === 0));
});

test('front screws of a 3x3 knob are in the strips at 38 from the centre', () => {
  const l = Object.assign(L(), { grid: [3, 3], elements: [{ type: 'knob', at: [0, 0], size: [3, 3] }] });
  const s = m.screwCandidates(l).map((x) => [x.x - 45, x.y - 45]);
  assert.ok(s.some(([x, y]) => x === 0 && y === -38));
  assert.ok(s.some(([x, y]) => x === 0 && y === 38));
});

test('the table box matches the tested 2x2 box at 25 degrees', () => {
  const b = m.boxSizes(knob2x2Box());
  assert.equal(b.depth.toFixed(1), '68.9');
  assert.equal(b.width, 76);
  assert.equal((b.cz).toFixed(1), '28.5');
  assert.equal((b.back).toFixed(1), '47.5');
  assert.equal((b.front - m.SPEC.BOX_BASE).toFixed(1), '12.4');
  assert.deepEqual(errors(knob2x2Box()), []);
});

test('box angle and cable exits are checked', () => {
  const a = knob2x2Box(); a.box.angle = 70;
  assert.ok(errors(a).some((e) => /0 to 60/.test(e)));
  const b = knob2x2Box(); b.box.cable[0].h = 60;
  assert.ok(errors(b).some((e) => /high, the wall has room/.test(e)));
  const c = knob2x2Box(); c.box.cable[0].at = 'top';
  assert.ok(errors(c).some((e) => /no top wall/.test(e)));
});

test('rail clamp: sizes, where it fits, and the parts it adds', () => {
  const c = m.railClamp(25);
  assert.equal(c.width, 47);
  assert.equal(c.axis, 19.5);
  assert.equal(c.bolt, 45);
  const a = knob2x2Box(); a.box.rail = { d: 25, on: 'bottom', angle: 0 };
  assert.deepEqual(errors(a), []);
  const q = m.partsList(a);
  assert.ok(q.some((x) => /rail clamp saddle for a 25 pipe/.test(x.part)));
  assert.equal(q.find((x) => /M5x45 hex bolt/.test(x.part)).count, 2);
  assert.deepEqual(JSON.parse(m.toJSON(a)).box.rail, { d: 25, on: 'bottom', angle: 0 });
  // 2x2 table box: the back wall above the 10 high cable exit is too low for the saddle
  const b = knob2x2Box(); b.box.rail = { d: 22, on: 'back', angle: 90 };
  assert.ok(errors(b).some((e) => /needs 44 x 30 on the back wall.*next to the cable exit.*It fits at no angle/.test(e)));
  b.box.cable[0].at = 'left-back';
  assert.deepEqual(errors(b), []);
  // a wall box on a clamp has no other fixing
  const w = Object.assign(knob2x2Box(), { box: Object.assign(m.defaultBox('wall'), { rail: { d: 38, on: 'back', angle: 30 } }) });
  assert.ok(errors(w).some((e) => /on a rail clamp has no `fix`/.test(e)));
  delete w.box.fix;
  assert.deepEqual(errors(w), []);
  assert.ok(!m.partsList(w).some((x) => /VHB/.test(x.part)));
  w.box.rail.d = 32;
  assert.ok(m.validate(w).some((x) => x.level === 'warn' && /not one of the standard pipe sizes/.test(x.text)));
});

test('switches, buttons and sockets: tile sizes, frame openings, parts and box depth', () => {
  assert.equal(m.tileOpening([1, 1]).toFixed(1), '16.0');
  assert.equal(m.tileOpening([2, 1]).toFixed(1), '27.9');
  assert.equal(m.tileOpening([2, 2]).toFixed(1), '57.9');
  const l = Object.assign(L(), { grid: [6, 2], mount: 'rear', elements: [
    { type: 'switch', kind: 'toggle', at: [0, 0], size: [1, 1] },
    { type: 'switch', kind: 'button', d: 19, at: [0, 1], size: [2, 1] },
    { type: 'socket', kind: 'usb', at: [2, 0], size: [2, 2] },
    { type: 'socket', kind: '12v', at: [4, 0], size: [2, 2] },
  ] });
  assert.deepEqual(errors(l), []);
  assert.deepEqual(JSON.parse(m.toJSON(l)).elements[1], { type: 'switch', at: [0, 1], size: [2, 1], kind: 'button', d: 19 });
  const p = m.partsList(l);
  assert.equal(p.find((x) => /toggle switch/.test(x.part)).count, 1);
  assert.ok(p.some((x) => /tile usb 2x2/.test(x.part)));
  assert.deepEqual(m.allowedCuts(l, 0), [2, 4], 'no split through a button or socket');
  // too small a tile, wrong kinds and sizes
  const a = clone(l); a.elements[2].size = [1, 1];
  assert.ok(errors(a).some((e) => /USB socket needs 36 through the frame, a 1x1 tile leaves 16. Use a 2x2 tile/.test(e)));
  const b = clone(l); b.elements[1].d = 20;
  assert.ok(errors(b).some((e) => /push button is 12, 16, 19, 22 mm/.test(e)));
  const c = clone(l); c.elements[0].kind = 'rocker';
  assert.ok(errors(c).some((e) => /switch is toggle or button/.test(e)));
  // a 12V socket alone in a wall box sets the depth: 65 behind + front wall + back plate
  const w = Object.assign(L(), { grid: [2, 2], mount: 'rear', elements: [{ type: 'socket', kind: '12v', at: [0, 0], size: [2, 2] }], box: m.defaultBox('wall') });
  assert.equal(m.boxSizes(w).depth.toFixed(1), (65 + m.SPEC.BOX_FRONT + m.SPEC.BOX_BASE).toFixed(1));
  assert.match(drillingTemplate(l), /r="18"/);
});

const clone = (o) => JSON.parse(JSON.stringify(o));

test('a 7.9 inch display: 8x3 tile, opening with ears, bed size, parts and box depth', () => {
  const l = Object.assign(L(), { grid: [8, 4], mount: 'rear', bed: [260, 260], elements: [
    { type: 'display', kind: 'waveshare-7.9', at: [0, 0], size: [8, 3] },
    { type: 'switch', kind: 'toggle', at: [0, 3], size: [1, 1] },
  ] });
  assert.deepEqual(errors(l), []);
  const o = m.openings(l).find((x) => x.rects);
  assert.deepEqual([o.w, o.h, o.ears], [212, 73.8, [227.2, 12]]);
  assert.equal(m.openingOutline(o).length, 12);
  assert.equal(m.openingDist(o, 120, 45), 0, 'the centre is inside');
  assert.equal(m.openingDist(o, 0, 45).toFixed(1), '6.4', 'the ears end 6.4 from the tile edge');
  const p = m.partsList(l);
  assert.ok(p.some((x) => /Waveshare 7.9inch/.test(x.part) && /right-angle/.test(x.note)));
  assert.equal(p.find((x) => /M2.5x6/.test(x.part)).count, 4);
  assert.match(drillingTemplate(l), /212 x 73.8, ears to 227.2/);
  // turned is fine, other sizes are not, and the tile must fit the bed
  const t = Object.assign(clone(l), { grid: [4, 8] });
  t.elements = [{ type: 'display', kind: 'waveshare-7.9', at: [0, 0], size: [3, 8] }];
  assert.deepEqual(errors(t), []);
  assert.equal(m.openings(t)[0].r, 113.6);
  const a = clone(l); a.elements[0].size = [7, 3];
  assert.ok(errors(a).some((e) => /needs a 8x3 or 3x8 tile, not 7x3/.test(e)));
  const b = clone(l); b.bed = [220, 220];
  assert.ok(errors(b).some((e) => /tile is 239.6 x 89.6 and does not fit the bed of 220 x 220/.test(e)));
  // in a wall box the display sets the depth: 55 behind
  const w = Object.assign(clone(t), { box: m.defaultBox('wall') });
  assert.equal(m.boxSizes(w).depth.toFixed(1), (55 + m.SPEC.BOX_FRONT + m.SPEC.BOX_BASE).toFixed(1));
});

test('frames larger than the bed split along grid lines that miss every knob', () => {
  const l = Object.assign(L(), { grid: [7, 3], elements: [{ type: 'knob', at: [0, 0], size: [2, 2] }, { type: 'knob', at: [4, 0], size: [2, 3] }] });
  const s = m.framePieces(l);
  assert.equal(s.ok, true);
  assert.equal(s.pieces.length, 2);
  for (const k of s.cutsX) assert.ok(k !== 1 && k !== 5);
  assert.ok(s.pieces.every((p) => p.w <= 220 && p.h <= 220));
  assert.ok(s.pieces.every((p) => p.w >= 60), 'no thin strip left over');
});

test('a frame that can only split through a knob is an error', () => {
  const l = Object.assign(L(), { grid: [3, 3], bed: [90, 90], elements: [{ type: 'knob', at: [0, 0], size: [3, 3] }] });
  assert.ok(errors(l).some((e) => /without a split through a device opening/.test(e)));
});

test('parts list counts pins, cups and screws', () => {
  const p = m.partsList(L());
  const get = (re) => p.find((x) => re.test(x.part));
  assert.equal(get(/quarter-turn pin/).count, 8);
  assert.equal(get(/cup/).count, 1);
  assert.equal(get(/countersunk 3 mm/).count, 4);
  const q = m.partsList(knob2x2Box());
  assert.ok(q.some((x) => /box shell with the frame/.test(x.part)));
  assert.ok(!q.some((x) => /^frame|M3/.test(x.part)), 'a box has no frame print and no screws');
});

test('drilling template is 1:1 in mm with the device hole', () => {
  const t = drillingTemplate(L());
  assert.match(t, /width="166mm"/);
  assert.match(t, /r="28.95"/);
});

test('share links round-trip, names become file names, numbers accept a comma', () => {
  const j = m.toJSON(Object.assign(L(), { name: 'Steuerstand Ä' }));
  assert.equal(decodeLayout(encodeLayout(j)), j);
  assert.equal(decodeLayout('#x=1'), null);
  assert.equal(slug('Helm Panel #2'), 'helm-panel-2');
  assert.equal(slug(''), 'layout');
  assert.equal(parseNumber('2,5'), 2.5);
  assert.equal(parseNumber('2x'), undefined);
});
