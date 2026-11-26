# SPDX-License-Identifier: CC-BY-SA-4.0
"""3x3 knob test piece for helm-panel-generator: knob tile, frame with 8 bezel, quarter-turn pins,
two `front` frame screws under the tile and two `rear` nut pockets at the bezel.

Run with FreeCAD's Python. Sizes in mm. z = 0 is the tile face, +z points at the user, +y is up.
The cup and its key pattern come from hardware/case/case.py in BoatHacks/signalk-rotary-knob,
which is only read for the checks.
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

N = 3
HALF = N * U / 2              # 45, cell edge of the element
TS = HALF - GAP / 2           # 44.8, tile edge
PIN = HALF - 5                # pin centres at (+-40, +-40)
BZ, BZ_H, BZ_CLR = 8.0, 2.0, .2
BI = TS + BZ_CLR              # 45.0, inner edge of the bezel
BO = BI + BZ                  # 53.0, outer edge
ZT = -TILE_T                  # top of the frame under the tile

# knob, as in case.py
HOLE_D, KEY, KEY_ANGLES = 57.2, .4, (90, 210, 330)
OPENING_D = 57.9              # device opening in the frame and boat hole

# frame screws
SCREW_D, HEAD_D, HEAD_SINK = 3.4, 6.0, .2    # front: countersunk 3, head 0.2 below the frame top
FRONT = [(0, 38), (0, -38)]
NUT_F, NUT_H, REAR_TOP = 5.7, 2.8, 4.6       # rear: hex nut pocket from the boat side, blind hole to 4.6
REAR = [(BI, 0), (-BI, 0)]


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


def hex_prism(f, z0, z1, x, y):
    r = f / math.sqrt(3)
    pts = [V(x + r * math.cos(math.radians(90 + 60 * i)), y + r * math.sin(math.radians(90 + 60 * i)), z0) for i in range(6)]
    return extrude(pts, V(0, 0, z1 - z0))   # flats face +-x


def make_frame():
    f = box(-BO, BO, -BO, BO, ZB, 0)
    f = f.makeFillet(BZ, [e for e in f.Edges if abs(e.tangentAt(e.FirstParameter).z) > .9])  # rounded outer corners
    slope = [(BI, 0), (BO, ZB + BZ_H), (BO + 5, ZB + BZ_H), (BO + 5, 5), (BI, 5)]
    cut = extrude([V(x, -70, z) for x, z in slope], V(0, 140, 0))
    corner = box(BI, BO + 5, BI, BO + 5, ZB + BZ_H, 5).cut(
        Part.makeCone(BZ, 0, -ZB - BZ_H, V(BI, BI, ZB + BZ_H)))   # the slope turns as a cone at the corner
    for a in (0, 90, 180, 270):
        f = f.cut(rot(cut, a)).cut(rot(corner, a))
    f = f.cut(box(-BI, BI, -BI, BI, ZT, 1))             # room for the tile
    f = f.cut(cyl(OPENING_D / 2, ZB - 1, 1))
    for x in (-PIN, PIN):
        for y in (-PIN, PIN):
            f = f.cut(at(pocket(), x, y))
            f = f.cut(at(slot(ZC - .01, 5).common(cyl(tp.POCKET_R - .05, -30, 9)), x, y))
    zh = ZT - HEAD_SINK
    sink = (HEAD_D - SCREW_D) / 2
    for x, y in FRONT:
        f = f.cut(cyl(SCREW_D / 2, ZB - 1, 1, x, y))
        f = f.cut(Part.makeCone(SCREW_D / 2, HEAD_D / 2 + HEAD_SINK + .5, sink + HEAD_SINK + .5, V(x, y, zh - sink)))
    for x, y in REAR:
        f = f.cut(hex_prism(NUT_F, ZB - 1, ZB + NUT_H, x, y))
        f = f.cut(cyl(SCREW_D / 2, ZB - 1, ZB + REAR_TOP, x, y))
    return f.removeSplitter()


def check(frame, tile, pin):
    print("frame and tile overlap %.3f" % frame.common(tile).Volume)
    q = at(rot(pin, -90), PIN, PIN)       # closed
    print("closed pin overlap %.3f" % (q.common(frame).Volume + q.common(tile).Volume))
    for x, y in REAR:
        zt = ZB + REAR_TOP
        above = frame.common(cyl(SCREW_D / 2 + 1, zt, 9, x, y)).BoundBox
        print("rear nut at (%.0f,%.0f): plastic over the blind hole %.1f to %.1f" % (x, y, zt, above.ZMax))
        # thinnest plastic over the nut pocket, under the slope at its outer flat
        xo = abs(x) + NUT_F / 2
        print("   bezel height over the outer flat %.2f, pocket top %.2f" % (-ZB - (xo - BI) * (-ZB - BZ_H) / BZ, NUT_H))
    case = os.environ.get("KNOB_CASE")   # folder with case.py from the knob repo
    try:
        if not case:
            raise RuntimeError("set KNOB_CASE")
        sys.path.insert(0, case)
        import case as kc
        cup = kc.make_gauge(45.8, 2)
        print("cup and tile overlap %.2f (crush ribs, expected about 1)" % cup.common(tile).Volume)
        print("cup and frame overlap %.3f" % cup.common(frame).Volume)
        print("cup and pins overlap %.3f" % sum(cup.common(at(rot(pin, -90), x, y)).Volume for x in (-PIN, PIN) for y in (-PIN, PIN)))
    except Exception as e:
        print("cup check skipped:", e)


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "stl"), exist_ok=True)
    fr, ti = make_frame(), make_tile()
    pin = make_pin(tp.PRELOAD["loose"], 0)   # no dot on the final pin
    export(fr, "knob3x3-frame")
    export(ti, "knob3x3-tile", True)
    export(pin, "pin")
    print("frame %.1f cm3, tile %.1f cm3" % (fr.Volume / 1000, ti.Volume / 1000))
    check(fr, ti, pin)
