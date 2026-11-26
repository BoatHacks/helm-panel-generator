# SPDX-License-Identifier: CC-BY-SA-4.0
"""2x2 knob peg tile for helm-panel-generator: plain pegs on the back instead of quarter-turn pins.
Fits the frame of knob2x2.py. Three tiles with peg 4.8, 4.9, 5.0 (1, 2, 3 dots on the back).

Run with FreeCAD's Python. Sizes in mm. z = 0 is the tile face, +z points at the user, +y is up.
"""
import os, sys
if os.name == "nt":
    sys.path.append(os.path.dirname(sys.executable))
import FreeCAD, Part
V = FreeCAD.Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from testpiece import cyl, box, rot, at, export, TILE_T, ZC
import knob2x2 as k

PEG_L, PEG_CH = 2.4, .4
PEGS = {4.8: 1, 4.9: 2, 5.0: 3}


def make_peg_tile(d, marks):
    t = box(-k.TS, k.TS, -k.TS, k.TS, -TILE_T, 0)
    t = t.makeChamfer(.4, [e for e in t.Edges if e.BoundBox.ZMin > -.01])
    t = t.cut(cyl(k.HOLE_D / 2, -9, 5))
    r = k.HOLE_D / 2
    for a in k.KEY_ANGLES:
        t = t.cut(rot(box(r - 2, r + k.KEY + .1, -2.15, 2.15, -9, 5), a))
    z0 = -TILE_T
    zt = z0 - PEG_L
    peg = cyl(d / 2, zt + PEG_CH, z0 + .01).fuse(Part.makeCone(d / 2 - PEG_CH, d / 2, PEG_CH, V(0, 0, zt)))
    for x in (-k.PIN, k.PIN):
        for y in (-k.PIN, k.PIN):
            t = t.fuse(at(peg, x, y))
    for i in range(marks):   # dots on the back, bottom edge
        t = t.cut(cyl(.5, z0 - 1, z0 + .3, (i - (marks - 1) / 2.0) * 2.0, -k.TS + 1.6))
    return t.removeSplitter()


if __name__ == "__main__":
    fr = k.make_frame()
    for d, m in PEGS.items():
        t = make_peg_tile(d, m)
        export(t, "knob2x2-peg-%.1f" % d, True)
        print("   peg %.1f: overlap with frame %.3f, peg tip %.1f above the boat surface (pocket ceiling at %.1f)" % (
            d, t.common(fr).Volume, -TILE_T - PEG_L - k.ZB, ZC - k.ZB))
