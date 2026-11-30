// SPDX-License-Identifier: Apache-2.0
// 3D preview with three.js. Shapes follow the spec sizes but are drawn simply: no pin slots, pockets or
// nut pockets, and the knob above the face is only a stand-in. The STL files come from the generator.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { SPEC, panelSize, elementRect, pinCentres, boxSizes, railPlace, openings, openingOutline, deviceOf } from './model.js';

const PANEL = SPEC.TILE_T + SPEC.FRAME_T;

function cssColor(name) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return new THREE.Color(v || '#888888');
}

function roundRectShape(hw, hh, r) {
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, Math.PI, 1.5 * Math.PI, false);
  return s;
}
function rectShape(x0, y0, x1, y1) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0);
  return s;
}
function circlePath(x, y, r) {
  const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p;
}

/** Outline of the panel (rounded rect) as points, counter-clockwise, in panel coordinates. */
function outlinePoints(hw, hh, r, n) {
  const pts = [];
  const corners = [[hw - r, -hh + r, -90], [hw - r, hh - r, 0], [-hw + r, hh - r, 90], [-hw + r, -hh + r, 180]];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= n; i++) {
      const a = (a0 + 90 * i / n) * Math.PI / 180;
      pts.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)));
    }
  }
  return pts;
}

/** The bezel slope: inner rectangle at the tile face, outer rounded edge 2.0 above the boat, a cone at each corner. */
function slopeGeometry(hx, hy) {
  const B = SPEC.BEZEL, N = 10, pos = [];
  const pairs = [];
  const corners = [[hx, -hy, -90], [hx, hy, 0], [-hx, hy, 90], [-hx, -hy, 180]];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= N; i++) {
      const a = (a0 + 90 * i / N) * Math.PI / 180;
      pairs.push([[cx, cy, PANEL], [cx + B * Math.cos(a), cy + B * Math.sin(a), SPEC.BEZEL_LOW]]);
    }
  }
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < pairs.length; i++) {
    const [ia, oa] = pairs[i], [ib, ob] = pairs[(i + 1) % pairs.length];
    if (ia[0] === ib[0] && ia[1] === ib[1]) pos.push(...ia, ...oa, ...ob);   // corner cone
    else quad(ia, oa, ob, ib);
  }
  // inner wall of the bezel, beside the tiles
  const inner = [[hx, -hy], [hx, hy], [-hx, hy], [-hx, -hy]];
  for (let i = 0; i < 4; i++) {
    const [x0, y0] = inner[i], [x1, y1] = inner[(i + 1) % 4];
    quad([x0, y0, PANEL], [x1, y1, PANEL], [x1, y1, SPEC.FRAME_T], [x0, y0, SPEC.FRAME_T]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Closed prism between two loops of the same outline, mapped by two functions. */
function loftPrism(pts2, mapTop, mapBottom) {
  const tri = THREE.ShapeUtils.triangulateShape(pts2, []);
  const top = pts2.map((p) => mapTop(p.x, p.y)), bot = pts2.map((p) => mapBottom(p.x, p.y));
  const pos = [];
  for (const [a, b, c] of tri) { pos.push(...top[a], ...top[b], ...top[c]); pos.push(...bot[a], ...bot[c], ...bot[b]); }
  for (let i = 0; i < pts2.length; i++) {
    const j = (i + 1) % pts2.length;
    pos.push(...top[i], ...bot[i], ...bot[j], ...top[i], ...bot[j], ...top[j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function labelTexture(text, w, h, color) {
  const c = document.createElement('canvas');
  const k = 8;
  c.width = Math.max(64, Math.round(w * k)); c.height = Math.max(64, Math.round(h * k));
  const g = c.getContext('2d');
  const fs = Math.min(9, (w - 8) / (text.length * 0.68), h * 0.35) * k;
  g.font = `700 ${fs}px ui-monospace, monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createPreview(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.addEventListener('change', () => draw());
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1.6);
  hemi.position.set(0, 0, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-300, -200, 500);
  scene.add(hemi, sun);
  let content = null, lastKey = '', disposed = false;

  function draw() { if (!disposed) renderer.render(scene, camera); }

  function resize() {
    const w = container.clientWidth || 600, h = container.clientHeight || 400;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
    draw();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  function disposeContent() {
    if (!content) return;
    content.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    scene.remove(content);
    content = null;
  }

  function update(layout, mode) {
    const night = mode === 'night';
    scene.background = cssColor('--bg-panel-muted');
    hemi.intensity = night ? 0.7 : 1.6; sun.intensity = night ? 0.9 : 2.2;
    const col = {
      frame: cssColor('--color-grey'), tile: cssColor('--text-muted'), knob: cssColor('--bg-panel'),
      ring: cssColor('--color-green'), box: cssColor('--color-teal').multiplyScalar(0.55),
      ground: cssColor('--bg-panel'), label: getComputedStyle(document.documentElement).getPropertyValue('--bg-base').trim(),
      inlay: getComputedStyle(document.documentElement).getPropertyValue('--color-orange').trim(),
    };
    const mat = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0, flatShading: true, side: THREE.DoubleSide }, extra || {}));
    disposeContent();
    content = new THREE.Group();
    const panel = new THREE.Group();
    const { w: PW, h: PH, tw, th } = panelSize(layout);
    const hx = tw / 2, hy = th / 2;
    const P = (x, y) => [x - hx, hy - y];          // layout mm to panel coordinates

    // frame
    const holePath = (o) => {
      if (!o.rects) return circlePath(...P(o.x, o.y), o.d / 2);
      const pts = openingOutline(o).map(([x, y]) => new THREE.Vector2(...P(x, y)));
      return new THREE.Path(pts.concat([pts[0]]));
    };
    const base = roundRectShape(PW / 2, PH / 2, SPEC.BEZEL);
    const block = rectShape(-hx, -hy, hx, hy);
    for (const o of openings(layout)) { base.holes.push(holePath(o)); block.holes.push(holePath(o)); }
    const frameMat = mat(col.frame);
    panel.add(new THREE.Mesh(new THREE.ExtrudeGeometry(base, { depth: SPEC.BEZEL_LOW, bevelEnabled: false, curveSegments: 24 }), frameMat));
    const blockMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(block, { depth: SPEC.FRAME_T - SPEC.BEZEL_LOW, bevelEnabled: false, curveSegments: 48 }), frameMat);
    blockMesh.position.z = SPEC.BEZEL_LOW;
    panel.add(blockMesh, new THREE.Mesh(slopeGeometry(hx, hy), frameMat));

    // tiles, pins, knobs, labels
    const tileMat = mat(col.tile), knobMat = mat(col.knob, { roughness: 0.5 });
    const ringMat = mat(col.ring, { emissive: col.ring, emissiveIntensity: night ? 0.35 : 0.6 });
    const pinMat = mat(col.tile.clone().multiplyScalar(0.8));
    const slotMat = mat(cssColor('--bg-base'));
    const metalMat = mat(cssColor('--text-muted'), { metalness: 0.7, roughness: 0.3, flatShading: false });
    for (const e of layout.elements) {
      if (!Array.isArray(e.at) || !Array.isArray(e.size)) continue;
      const R = elementRect(e);
      const [cx, cy] = P(R.cx, R.cy);
      const s = rectShape(cx - R.w / 2 + 0.2, cy - R.h / 2 + 0.2, cx + R.w / 2 - 0.2, cy + R.h / 2 - 0.2);
      const dev = deviceOf(e);
      if (e.type === 'knob') s.holes.push(circlePath(cx, cy, SPEC.HOLE_D / 2));
      else if (dev && dev.display) {
        const [ww, wh] = dev.win;
        s.holes.push(new THREE.Path([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => new THREE.Vector2(cx + a * ww / 2, cy + b * wh / 2))));
      } else if (dev) s.holes.push(circlePath(cx, cy, dev.hole / 2));
      const tile = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: SPEC.TILE_T, bevelEnabled: false, curveSegments: 48 }), tileMat);
      tile.position.z = SPEC.FRAME_T;
      panel.add(tile);
      if (e.type === 'knob') {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(SPEC.RING_D / 2, SPEC.RING_D / 2, 1.2, 64, 1, true), ringMat);
        ring.rotation.x = Math.PI / 2; ring.position.set(cx, cy, PANEL + 0.6);
        const ringTop = new THREE.Mesh(new THREE.RingGeometry(46.7 / 2, SPEC.RING_D / 2, 64), ringMat);
        ringTop.position.set(cx, cy, PANEL + 1.2);
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(SPEC.GRIP_D / 2 - 0.6, SPEC.GRIP_D / 2, 18, 64), knobMat);
        grip.rotation.x = Math.PI / 2; grip.position.set(cx, cy, PANEL + 1.9 + 9);
        const mark = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8, 0.6), slotMat);
        mark.position.set(cx, cy + SPEC.GRIP_D / 2 - 7, PANEL + 1.9 + 18.3);
        panel.add(ring, ringTop, grip, mark);
      }
      if (dev && dev.display) {
        // the glass behind the tile, in the frame opening
        const glass = new THREE.Mesh(new THREE.BoxGeometry(dev.glass[0], dev.glass[1], 2), slotMat);
        glass.position.set(cx, cy, SPEC.FRAME_T - 1);
        panel.add(glass);
      } else if (dev) panel.add(...deviceMeshes(e, dev, cx, cy, PANEL, { metal: metalMat, dark: knobMat, slot: slotMat }));
      if (layout.fixing === 'lock' && e.fixing !== 'peg') {
        for (const [px, py] of pinCentres(e)) {
          const [x, y] = P(px, py);
          const head = new THREE.Mesh(new THREE.CylinderGeometry(SPEC.PIN_HEAD / 2, SPEC.PIN_HEAD / 2, 1.4, 24), pinMat);
          head.rotation.x = Math.PI / 2; head.position.set(x, y, PANEL + 0.7);
          const slot = new THREE.Mesh(new THREE.BoxGeometry(6, 1.1, 0.3), slotMat);   // horizontal = closed
          slot.position.set(x, y, PANEL + 1.45);
          panel.add(head, slot);
        }
      } else if (layout.fixing === 'm3') {
        for (const [px, py] of pinCentres(e)) {
          const [x, y] = P(px, py);
          const head = new THREE.Mesh(new THREE.CircleGeometry(3, 24), pinMat);
          head.position.set(x, y, PANEL + 0.05);
          panel.add(head);
        }
      }
      if (e.label && e.label.text && e.label.text.trim()) {
        const lh = e.type === 'knob' ? 8 : dev ? Math.max(3, R.h / 2 - dev.face - 1.5) : R.h - 0.4;
        const ly = e.type === 'knob' ? cy - R.h / 2 + 4 + 4 : dev ? cy - R.h / 2 + 0.5 + lh / 2 : cy;
        const tex = labelTexture(e.label.text, R.w - 0.4, lh, e.label.style === 'inlay' ? col.inlay : col.label);
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(R.w - 0.4, lh), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
        plane.position.set(cx, ly, PANEL + 0.05);
        panel.add(plane);
      }
    }

    // where the panel sits: matrix from panel to world (x back, y sideways, z up), as in box2x2.py
    const box = boxSizes(layout);
    const angle = box && box.type === 'table' ? box.angle : 90;
    const a = angle * Math.PI / 180, CA = Math.cos(a), SA = Math.sin(a);
    const cz = box && box.type === 'table' ? box.cz : PH / 2 + 20;
    const M = new THREE.Matrix4().set(0, CA, -SA, 0, -1, 0, 0, 0, 0, SA, CA, cz, 0, 0, 0, 1);
    const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M).toArray();
    const outline = outlinePoints(PW / 2, PH / 2, SPEC.BEZEL, 8);
    const boxMat = mat(col.box);
    const groundMat = mat(col.ground, { roughness: 1 });
    const rail = box ? railPlace(layout) : null;
    let face = null;                     // where the rail clamp sits: centre, across, along and outward directions
    if (box && box.type === 'table') {
      content.add(new THREE.Mesh(loftPrism(outline, (x, y) => world(x, y, 0), (x, y) => { const p = world(x, y, 0); return [p[0], p[1], -SPEC.BOX_BASE]; }), boxMat));
      if (rail) {
        face = rail.on === 'bottom'
          ? { c: [rail.v, 0, -SPEC.BOX_BASE], u: [0, 1, 0], v: [1, 0, 0], n: [0, 0, -1] }
          : { c: [box.depth / 2, 0, rail.v], u: [0, 1, 0], v: [0, 0, 1], n: [1, 0, 0] };
      } else {
        const table = new THREE.Mesh(new THREE.BoxGeometry(PH * 3, PW * 3, 2), groundMat);
        table.position.set(0, 0, -SPEC.BOX_BASE - 1);
        content.add(table);
      }
    } else {
      const D = box ? box.depth : 0;
      if (box) content.add(new THREE.Mesh(loftPrism(outline, (x, y) => world(x, y, 0), (x, y) => world(x, y, -D)), boxMat));
      if (rail) {
        face = rail.on === 'bottom'
          ? { c: [D - rail.v, 0, cz - PH / 2], u: [0, -1, 0], v: [-1, 0, 0], n: [0, 0, -1] }
          : { c: [D, 0, cz + rail.v], u: [0, 1, 0], v: [0, 0, 1], n: [1, 0, 0] };
      } else {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(4, PW + 120, PH + 100), groundMat);
        const c = world(0, 0, -D - 2);
        wall.position.set(c[0], c[1], c[2]);
        content.add(wall);
      }
    }
    if (face) {
      // saddle and cap as one block, and the pipe through it
      const V = (a) => new THREE.Vector3(...a);
      const n = V(face.n), v = V(face.v), u = V(face.u);   // u right, v up, seen from outside the face
      const a = rail.angle * Math.PI / 180;
      const p = u.clone().multiplyScalar(Math.cos(a)).add(v.clone().multiplyScalar(Math.sin(a)));
      const q = new THREE.Vector3().crossVectors(n, p);
      const c = rail.clamp;
      const block = new THREE.Mesh(new THREE.BoxGeometry(c.length, c.width, c.stack), mat(cssColor('--color-orange').multiplyScalar(0.6)));
      block.matrixAutoUpdate = false;
      block.matrix.makeBasis(p, q, n).setPosition(V(face.c).addScaledVector(n, c.stack / 2));
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(c.d / 2, c.d / 2, Math.max(PW, PH) * 3, 48), mat(cssColor('--color-grey'), { metalness: 0.6, roughness: 0.35, flatShading: false }));
      pipe.matrixAutoUpdate = false;
      pipe.matrix.makeBasis(q, p, n).setPosition(V(face.c).addScaledVector(n, c.axis));
      content.add(block, pipe);
    }
    panel.matrixAutoUpdate = false;
    panel.matrix.copy(M);
    content.add(panel);
    scene.add(content);

    // camera: keep the user's view while editing, reset when the panel size or box changes
    const key = [PW, PH, box ? box.type + box.angle : 'none', rail ? rail.on : ''].join('|');
    if (key !== lastKey) {
      lastKey = key;
      const centre = new THREE.Vector3(...world(0, 0, PANEL / 2));
      const r = Math.max(PW, PH) * 0.5 + 40;
      const dist = r / Math.tan(camera.fov * Math.PI / 360) * 0.95;
      const dir = new THREE.Vector3(-1, -0.4, 0.8).normalize();
      camera.position.copy(centre).addScaledVector(dir, dist);
      controls.target.copy(centre);
      controls.update();
    }
    resize();
  }

  return {
    update,
    dispose() { disposed = true; ro.disconnect(); controls.dispose(); disposeContent(); renderer.dispose(); renderer.domElement.remove(); },
  };
}

/** A simple look of a switch, button or socket on its tile: nut and lever, bezel and cap, or ring and cover. */
function deviceMeshes(e, dev, cx, cy, top, m) {
  const out = [];
  const cyl = (r0, r1, h, z, mat, seg) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg || 32), mat);
    c.rotation.x = Math.PI / 2; c.position.set(cx, cy, z + h / 2);
    return c;
  };
  if (e.kind === 'toggle') {
    out.push(cyl(8, 8, 2, top, m.metal, 6));                         // hex nut
    out.push(cyl(6, 6, 3, top + 2, m.metal));                        // bushing
    const lever = cyl(1.6, 2.2, 18, 0, m.metal);
    lever.rotation.x = Math.PI / 2 + 0.35; lever.position.set(cx, cy + 3, top + 5 + 8.5);
    out.push(lever);
  } else if (e.kind === 'button') {
    const r = (e.d === undefined ? 16 : e.d) / 2;
    out.push(cyl(r + 2, r + 2, 1.5, top, m.metal));                 // flat bezel
    out.push(cyl(r - 1, r - 1, 2.5, top + 1.5, m.dark));            // cap
  } else {
    out.push(cyl(19, 19, 2, top, m.metal));                          // ring
    out.push(cyl(17, 17, 4, top + 2, m.dark));                       // cover
    out.push(cyl(3, 3, 0.4, top + 6, m.slot));                       // cover tab
  }
  return out;
}
