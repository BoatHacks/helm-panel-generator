# SPDX-License-Identifier: CC-BY-SA-4.0
"""Test piece for helm-panel-generator: one 1x1 cell with quarter-turn pins and two bezel sides.

Run with FreeCAD's Python. Sizes in mm. z = 0 is the tile face, +z points at the user, +y is up.
"""
import math, os, sys
if os.name == "nt":
    sys.path.append(os.path.dirname(sys.executable))
import FreeCAD, Part, Mesh, MeshPart
V = FreeCAD.Vector

U, GAP, TILE_T, FLOOR, FRAME_T = 30.0, .4, 3.0, 2.4, 5.2
MEMBRANE = .2                 # extra floor thickness, part of the skin if there is one
SKIN = False                  # True: the slots are closed by a skin that is pushed out after printing
ZB = -TILE_T - FRAME_T        # boat surface
ZC = -TILE_T - FLOOR - MEMBRANE  # pocket ceiling
POS = 10.0
SHAFT_D, SHAFT_HOLE, LUG_SPAN, LUG_W = 4.6, 5.0, 7.4, 2.6
SLOT_L, SLOT_W, POCKET_R = 7.8, 3.0, 4.1
HEAD_D, HEAD_H, CONE_R = 8.4, 3.0, 3.9
COIN_W, COIN_D = 2.2, 1.5
RIB_R = 3.55                  # inner radius of the click rib, lug tip is 3.7
PRELOAD = dict(loose=-.10, nominal=.05, tight=.20)
BZ, BZ_H = 10.0, 2.0
BORE_D, BORE_POS, UNDER_HEAD, SCREW_D, SCREW_HEAD, SINK = 6.4, 5.4, 1.1, 3.4, 6.2, 1.4


def cyl(r, z0, z1, x=0, y=0):
    return Part.makeCylinder(r, z1 - z0, V(x, y, z0))


def box(x0, x1, y0, y1, z0, z1):
    return Part.makeBox(x1 - x0, y1 - y0, z1 - z0, V(x0, y0, z0))


def rot(s, a):
    c = s.copy(); c.rotate(V(0, 0, 0), V(0, 0, 1), a); return c


def at(s, x, y):
    c = s.copy(); c.translate(V(x, y, 0)); return c


def extrude(pts, vec):
    s = Part.Face(Part.makePolygon(pts + [pts[0]])).extrude(vec)
    if s.Volume < 0:
        s.reverse()
    return s


def slot(z0, z1):
    return cyl(SHAFT_HOLE / 2, z0, z1).fuse(rot(box(-SLOT_L / 2, SLOT_L / 2, -SLOT_W / 2, SLOT_W / 2, z0, z1), 45))


def sector(r0, r1, a0, a1, z0, z1):
    s = Part.makeCylinder(r1, z1 - z0, V(0, 0, z0), V(0, 0, 1), a1 - a0).cut(cyl(r0, z0 - 1, z1 + 1))
    return rot(s, a0)


def pocket():
    """Cavity behind the frame floor. Lugs enter at 45 degrees and turn clockwise to -45."""
    p = cyl(POCKET_R, ZB - 1, ZC)
    bars = [rot(box(-5, 5, -SLOT_W / 2, SLOT_W / 2, ZB - 2, ZC + 1), a) for a in (45, -45)]
    for k in (0, 180):
        blk = sector(SHAFT_HOLE / 2 + .1, POCKET_R + .5, 45 + k, 135 + k, ZB - 1, ZC)
        for b in bars:
            blk = blk.cut(b)
        p = p.cut(blk)
        rib = sector(RIB_R, POCKET_R + .5, 45 - 62 - 4 + k, 45 - 62 + 4 + k, ZB - 1, ZC)
        p = p.cut(rib)
    return p


def make_pin(preload, marks):
    zl = ZC + preload          # top of the lugs
    tip = ZB + .2
    r = SHAFT_D / 2
    pin = cyl(r, tip, 0)
    h = CONE_R - r
    pin = pin.fuse(Part.makeCone(r, CONE_R, h, V(0, 0, -h)))
    head = cyl(HEAD_D / 2, 0, HEAD_H)
    n = 24
    for i in range(n):         # knurl
        g = Part.makeBox(.6, .6, HEAD_H + 2, V(-.3, -.3, -1))
        g = rot(g, 45); g.translate(V(HEAD_D / 2 + .05, 0, 0))
        head = head.cut(rot(g, i * 360.0 / n))
    head = head.cut(box(-COIN_W / 2, COIN_W / 2, -9, 9, HEAD_H - COIN_D, HEAD_H + 1))  # vertical = open
    pin = pin.fuse(head)
    lug = box(-5, 5, -LUG_W / 2, LUG_W / 2, tip, zl).common(cyl(LUG_SPAN / 2, tip, zl))
    for k in (0, 180):         # leading side slopes down: -y of the +x lug
        w = extrude([V(0, -LUG_W / 2 - .1, zl + .1), V(0, -LUG_W / 2 - .1, zl - .8), V(0, 0, zl), V(0, 0, zl + .1)], V(6, 0, 0))
        lug = lug.cut(rot(w, k))
    pin = pin.fuse(cyl(r, tip, 0)).fuse(rot(lug, 45))
    for i in range(marks):     # dots on top: 1 loose, 2 nominal, 3 tight
        pin = pin.cut(cyl(.45, HEAD_H - .6, HEAD_H + 1, 2.6, (i - (marks - 1) / 2.0) * 1.5))
    return pin.removeSplitter()


def make_tile():
    s = U / 2 - GAP / 2
    t = box(-s, s, -s, s, -TILE_T, 0)
    t = t.makeChamfer(.4, [e for e in t.Edges if e.BoundBox.ZMin > -.01])
    for x in (-POS, POS):
        for y in (-POS, POS):
            t = t.cut(at(slot(-9, 5), x, y))
            h = CONE_R - SHAFT_D / 2
            t = t.cut(Part.makeCone(SHAFT_D / 2, CONE_R, h, V(x, y, -h)))
    return t.removeSplitter()


def make_frame():
    h = U / 2
    f = box(-h, h, -h, h, ZB, -TILE_T).cut(cyl(8, -20, 5))
    for x in (-POS, POS):
        for y in (-POS, POS):
            f = f.cut(at(pocket(), x, y))
            f = f.cut(at(slot(ZC + (MEMBRANE if SKIN else -.01), 5).common(cyl(POCKET_R - .05, -30, 9)), x, y))
    o = -h - BZ
    b = box(o, h, o, h, ZB, 0).cut(box(-h, 99, -h, 99, ZB - 1, 1))
    hb = -ZB
    prof = [(0, BZ_H), (BZ, hb), (BZ, hb + 9), (-1, hb + 9), (-1, BZ_H)]
    b = b.cut(extrude([V(o + a, -60, ZB + z) for a, z in prof], V(0, 120, 0)))
    b = b.cut(extrude([V(-60, o + a, ZB + z) for a, z in prof], V(120, 0, 0)))
    zh = ZB + UNDER_HEAD + SINK
    for x, y in ((o + BORE_POS, 0), (0, o + BORE_POS)):
        b = b.cut(cyl(BORE_D / 2, zh, 5, x, y)).cut(cyl(SCREW_D / 2, ZB - 1, 5, x, y))
        b = b.cut(Part.makeCone(SCREW_D / 2, SCREW_HEAD / 2, SINK, V(x, y, ZB + UNDER_HEAD)))
    return f.fuse(b).removeSplitter()


def make_cap():
    """Sits on the screw head, top slopes like the bezel. Local x points inwards (uphill)."""
    zh = UNDER_HEAD + SINK + .1
    c = cyl(BORE_D / 2 - .1, zh, 12)
    for i in range(6):
        c = c.fuse(rot(box(2.8, BORE_D / 2 + .08, -.35, .35, zh, 12), 30 + 60 * i))
    sl = (-ZB - BZ_H) / BZ
    z = lambda a: BZ_H + sl * (a + BORE_POS)
    c = c.cut(extrude([V(-9, -9, z(-9)), V(9, -9, z(9)), V(9, -9, 30), V(-9, -9, 30)], V(0, 18, 0)))
    c = c.cut(cyl(.9, z(0) , 20, BORE_D / 2 + .1, 0))
    return c.removeSplitter()


def export(s, name, flip=False):
    s = s.copy()
    if flip:
        s.rotate(V(0, 0, 0), V(1, 0, 0), 180)
    s.translate(V(0, 0, -s.BoundBox.ZMin))
    m = MeshPart.meshFromShape(Shape=s, LinearDeflection=.02, AngularDeflection=.1)
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "stl", name + ".stl")
    m.write(p); m = Mesh.Mesh(p); b = s.BoundBox
    print("%-12s valid=%s solids=%d %.1f x %.1f x %.1f closed=%s" % (name, s.isValid(), len(s.Solids), b.XLength, b.YLength, b.ZLength, m.isSolid()))


def check(frame, tile, pins):
    opened = frame
    for x in (-POS, POS):
        for y in (-POS, POS):
            opened = opened.cut(at(slot(ZC - .01, 5), x, y))  # membrane pushed out
    print("frame and tile overlap %.3f" % frame.common(tile).Volume)
    for n, p in pins.items():
        r = []
        for a in (0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100, -5, -10):
            q = at(rot(p, -a), POS, POS)
            r.append("%d:%.2f" % (a, q.common(opened).Volume + q.common(tile).Volume))
        print(n, "overlap mm3 by turn", " ".join(r))
        print("   insertion, lifted 1..8:", ["%.2f" % (lambda q: q.common(opened).Volume + q.common(tile).Volume)(
            (lambda c: (c.translate(V(0, 0, d)), c)[1])(at(p, POS, POS))) for d in (1, 2, 4, 6, 8)])


if __name__ == "__main__":
    fr, ti, ca = make_frame(), make_tile(), make_cap()
    pins = {n: make_pin(v, i + 1) for i, (n, v) in enumerate(PRELOAD.items())}
    export(fr, "frame-corner"); export(ti, "tile-1x1", True); export(ca, "cap")
    for n, p in pins.items():
        export(p, "pin-" + n)
    check(fr, ti, pins)
    h = -U / 2 - BZ
    c = ca.copy(); c.translate(V(h + BORE_POS, 0, ZB))
    print("cap and frame overlap %.3f (ribs)" % c.common(fr).Volume)
