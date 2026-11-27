# SPDX-License-Identifier: CC-BY-SA-4.0
"""2x2 knob test piece for helm-panel-generator: knob tile, frame with 8 bezel (rounded corners), quarter-turn pins
and `rear` nut pockets. Tests the 1.2 wall beside the cup hole.

Run with FreeCAD's Python. Sizes in mm. z = 0 is the tile face, +z points at the user, +y is up.
Set KNOB_CASE to the folder with case.py (BoatHacks/signalk-rotary-knob) for the cup checks.
"""
import math, os, sys
if os.name == "nt":
    sys.path.append(os.path.dirname(sys.executable))
import FreeCAD, Part
V = FreeCAD.Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import testpiece as tp
from testpiece import cyl, box, rot, at, extrude, slot, pocket, make_pin, export, U, GAP, TILE_T, ZB, ZC, CONE_R, SHAFT_D
from knob3x3 import hex_prism

N = 2
HALF = N * U / 2              # 30
TS = HALF - GAP / 2           # 29.8, tile edge
PIN = HALF - 5                # pin centres at (+-25, +-25)
BZ, BZ_H, BZ_CLR = 8.0, 2.0, .2
BI = TS + BZ_CLR              # 30.0, inner edge of the bezel
BO = BI + BZ                  # 38.0
ZT = -TILE_T

HOLE_D, KEY = 57.2, .4
KEY_TURN = 15                 # case keys at 90, 210, 330 turned by 15: none on an axis, wall >= 1.1
KEY_ANGLES = [a + KEY_TURN for a in (90, 210, 330)]
OPENING_D = 57.9

SCREW_D, NUT_F, NUT_H, REAR_TOP = 3.4, 5.7, 2.8, 4.0   # blind hole top, below the slope
NUT_OUT = 3.0                 # nut centre outside the bezel inner edge, clear of the 57.9 opening
REAR = [(BI + NUT_OUT, 0), (-BI - NUT_OUT, 0), (0, BI + NUT_OUT), (0, -BI - NUT_OUT)]


def make_tile():
    t = box(-TS, TS, -TS, TS, -TILE_T, 0)
    t = t.makeChamfer(.4, [e for e in t.Edges if e.BoundBox.ZMin > -.01])
    t = t.cut(cyl(HOLE_D / 2, -9, 5))
    r = HOLE_D / 2
    for a in KEY_ANGLES:
        t = t.cut(rot(box(r - 2, r + KEY + .1, -2.15, 2.15, -9, 5), a))
    h = CONE_R - SHAFT_D / 2
    for x in (-PIN, PIN):
        for y in (-PIN, PIN):
            t = t.cut(at(slot(-9, 5), x, y))
            t = t.cut(Part.makeCone(SHAFT_D / 2, CONE_R, h, V(x, y, -h)))
    return t.removeSplitter()


def make_frame(rear=True):
    f = box(-BO, BO, -BO, BO, ZB, 0)
    f = f.makeFillet(BZ, [e for e in f.Edges if abs(e.tangentAt(e.FirstParameter).z) > .9])
    slope = [(BI, 0), (BO, ZB + BZ_H), (BO + 5, ZB + BZ_H), (BO + 5, 5), (BI, 5)]
    cut = extrude([V(x, -50, z) for x, z in slope], V(0, 100, 0))
    corner = box(BI, BO + 5, BI, BO + 5, ZB + BZ_H, 5).cut(Part.makeCone(BZ, 0, -ZB - BZ_H, V(BI, BI, ZB + BZ_H)))
    for a in (0, 90, 180, 270):
        f = f.cut(rot(cut, a)).cut(rot(corner, a))
    f = f.cut(box(-BI, BI, -BI, BI, ZT, 1))
    f = f.cut(cyl(OPENING_D / 2, ZB - 1, 1))
    for x in (-PIN, PIN):
        for y in (-PIN, PIN):
            f = f.cut(at(pocket(), x, y))
            f = f.cut(at(slot(ZC - .01, 5).common(cyl(tp.POCKET_R - .05, -30, 9)), x, y))
    for x, y in (REAR if rear else []):
        n = hex_prism(NUT_F, ZB - 1, ZB + NUT_H, 0, 0)       # flats face +-x
        if x == 0:
            n = rot(n, 90)                                   # flats parallel to the bezel edge
        f = f.cut(at(n, x, y)).cut(cyl(SCREW_D / 2, ZB - 1, ZB + REAR_TOP, x, y))
    return f.removeSplitter()


def check(frame, tile, pin):
    print("frame and tile overlap %.3f" % frame.common(tile).Volume)
    print("closed pin overlap %.3f" % sum(at(rot(pin, -90), x, y).common(frame.fuse(tile)).Volume
                                         for x in (-PIN, PIN) for y in (-PIN, PIN)))
    # thinnest tile wall: rays from the centre, outer edge minus the last inner crossing
    sec = tile.slice(V(0, 0, 1), -1.5)
    walls = []
    for a in range(0, 360, 1):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        ray = Part.LineSegment(V(0, 0, -1.5), V(60 * c, 60 * s, -1.5)).toShape()
        pts = sorted((v.Point.Length for e in sec for v in ray.section(e).Vertexes))
        if len(pts) >= 2:
            walls.append((pts[-1] - pts[-2], a))
    print("thinnest tile wall %.2f at %d deg (beside the hole, slots included)" % min(walls))
    for x, y in REAR:
        d = abs(x) + abs(y)
        print("rear nut at (%.0f,%.0f): wall to the opening %.2f, bezel over the outer flat %.2f (pocket %.1f)" % (
            x, y, d - NUT_F / 2 - OPENING_D / 2, -ZB - (d + NUT_F / 2 - BI) * (-ZB - BZ_H) / BZ, NUT_H))
    case = os.environ.get("KNOB_CASE")
    try:
        if not case:
            raise RuntimeError("set KNOB_CASE")
        sys.path.insert(0, case)
        import case as kc
        cup = rot(kc.make_gauge(45.8, 2), KEY_TURN)
        print("cup and tile overlap %.2f (crush ribs)" % cup.common(tile).Volume)
        print("cup and frame overlap %.3f" % cup.common(frame).Volume)
        print("cup and closed pins overlap %.3f" % sum(cup.common(at(rot(pin, -90), x, y)).Volume
                                                      for x in (-PIN, PIN) for y in (-PIN, PIN)))
    except Exception as e:
        print("cup check skipped:", e)


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "stl"), exist_ok=True)
    fr, ti = make_frame(), make_tile()
    pin = make_pin(tp.PRELOAD["loose"], 0)   # no dot on the final pin
    export(fr, "knob2x2-frame")
    export(ti, "knob2x2-tile", True)
    print("frame %.1f cm3, tile %.1f cm3" % (fr.Volume / 1000, ti.Volume / 1000))
    check(fr, ti, pin)
