# SPDX-License-Identifier: CC-BY-SA-4.0
"""2x2 knob table box for helm-panel-generator: a wedge with the panel face tilted by ANGLE.

Two parts: a shell (tilted front wall, low front side, left and right sides) and a base that carries the back wall.
The panel (knob2x2 frame and tile) sits on the shell front wall as on a boat surface and is held by four M3x6 screws
from inside into the frame nut pockets. They are reached through the open back before the base goes on.

Run with FreeCAD's Python. Sizes in mm.
World: X points to the back (away from the user), Y sideways, Z up, z = 0 is the top of the base plate.
Panel: x right, y up the slope, z out of the box face, origin at the centre of the box face.
Set KNOB_CASE to the folder with case.py for the cup checks.
"""
import math, os, sys
if os.name == "nt":
    sys.path.append(os.path.dirname(sys.executable))
import FreeCAD, Part
V = FreeCAD.Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from testpiece import cyl, box, rot, at, export
import knob2x2 as k

ANGLE = 25.0
EXTRA_DEPTH = 0.0
HALF, CORNER = k.BO, k.BZ      # 38, 8: the panel outline
W, FW, BT = 2.4, 2.4, 3.0      # walls, front wall, base plate
PANEL_H = -k.ZB                # 8.2 from the box face to the tile face
CUP_REACH = 24.6 - PANEL_H     # 16.4 behind the box face
CUP_R = 25.65                  # cup tube outside radius
CABLE_ROOM = 15.0              # behind the cup, along its axis
CABLE_W, CABLE_H = 5.0, 10.0   # cable exit, height above the base plate, round top
BOSS_R, BOSS_AT, PILOT_R, PILOT_L = 3.5, 30.0, 1.3, 12.0
SCREW_R, HEAD_R, HEAD_ROOM = 1.7, 3.3, 3.5      # M3x6, head 5.5
BACK_HALF, CLR = 26.0, .2      # back opening in the shell, clearance to the base back wall

a = math.radians(ANGLE)
CA, SA = math.cos(a), math.sin(a)
# height of the face centre: cable room below the cup along its axis, and 2 below the lowest cup edge
CZ = max((CUP_REACH + CABLE_ROOM) * CA, CUP_REACH * CA + CUP_R * SA + 2) + EXTRA_DEPTH
M = FreeCAD.Matrix(0, CA, -SA, 0,
                   -1, 0, 0, 0,
                   0, SA, CA, CZ,
                   0, 0, 0, 1)


def world(s):
    c = s.copy(); c.transformShape(M); return c


def panel(s):
    c = s.copy(); c.transformShape(M.inverse()); return c


def wpt(x, y, z=0):
    return M.multiply(V(x, y, z))


def outline(hx, hy, r):
    b = box(-hx, hx, -hy, hy, 0, 1)
    b = b.makeFillet(r, [e for e in b.Edges if abs(e.tangentAt(e.FirstParameter).z) > .9])
    return [f for f in b.Faces if f.BoundBox.ZMax < 1e-6][0]


def prism(face):
    return world(face).extrude(V(0, 0, -400))


def below(t):
    return world(box(-300, 300, -300, 300, -600, t))


def zband(z0, z1):
    return box(-300, 300, -300, 300, z0, z1)


def axis_cyl(r, z0, z1, x, y):
    return world(cyl(r, z0, z1, x, y))


XO = HALF * CA                 # outer back wall (flat part)
XI = XO - W                    # inner back wall
SCREWS = k.REAR


def make_shell():
    outer = prism(outline(HALF, HALF, CORNER)).common(zband(0, 300))
    inner = prism(outline(HALF - W, HALF - W / CA, CORNER - W)).common(below(-FW)).common(zband(-1, 300))
    s = outer.cut(inner)
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = wpt(sx * BOSS_AT, sy * BOSS_AT)
            s = s.fuse(cyl(BOSS_R, 0, 300, p.x, p.y).common(outer))
    s = s.cut(box(XI - .01, 300, -BACK_HALF, BACK_HALF, -1, 300).common(below(-FW)))
    s = s.cut(axis_cyl(k.OPENING_D / 2, -40, 1, 0, 0))
    for x, y in SCREWS:
        s = s.cut(axis_cyl(SCREW_R, -40, 1, x, y)).cut(axis_cyl(HEAD_R, -FW - HEAD_ROOM, -FW + .01, x, y))
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = wpt(sx * BOSS_AT, sy * BOSS_AT)
            s = s.cut(cyl(PILOT_R, -1, PILOT_L, p.x, p.y))
    return s.removeSplitter()


def make_base():
    b = prism(outline(HALF, HALF, CORNER)).common(zband(-BT, 0))
    wall = box(XI, XO, -BACK_HALF + CLR, BACK_HALF - CLR, -.01, 300).common(below(-FW - CLR))
    b = b.fuse(wall)
    for x, y in SCREWS:
        b = b.cut(axis_cyl(HEAD_R, -FW - HEAD_ROOM, -FW + .01, x, y))
    r = CABLE_W / 2                         # exit at the bottom back, open downwards so the cable lays in
    b = b.cut(box(XI - 1, XO + 1, -r, r, -BT - 1, CABLE_H - r))
    b = b.cut(Part.makeCylinder(r, W + 2, V(XI - 1, 0, CABLE_H - r), V(1, 0, 0)))
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = wpt(sx * BOSS_AT, sy * BOSS_AT)
            b = b.cut(cyl(SCREW_R, -BT - 1, 1, p.x, p.y))
            b = b.cut(Part.makeCone(3.2, SCREW_R, 3.2 - SCREW_R, V(p.x, p.y, -BT)))
    return b.removeSplitter()


def on_box(s):
    """A part in tile coordinates (z = 0 tile face) placed on the box."""
    c = s.copy(); c.translate(V(0, 0, PANEL_H)); return world(c)


def check(shell, base):
    fr, ti = on_box(k.make_frame()), on_box(k.make_tile())
    for n, (p, q) in dict(shell_base=(shell, base), frame_shell=(fr, shell), frame_base=(fr, base),
                          tile_shell=(ti, shell)).items():
        print("%-12s overlap %.3f" % (n, p.common(q).Volume))
    lo, hi = wpt(0, -HALF), wpt(0, HALF)
    print("face centre %.1f above the base, front edge %.1f, back edge %.1f; footprint %.1f x %.1f; total height %.1f" % (
        CZ, lo.z, hi.z, 2 * XO, 2 * HALF, hi.z + BT))
    t = wpt(0, 0, -CUP_REACH)
    print("cable room along the cup axis to the base %.1f" % (t.z / CA))
    for x, y in SCREWS:   # straight screwdriver from the head along the axis, base off
        d = axis_cyl(1.6, -80, -FW - HEAD_ROOM, x, y)
        print("screwdriver to (%.0f,%.0f): hits shell %.2f" % (x, y, d.common(shell).Volume))
    case = os.environ.get("KNOB_CASE")
    try:
        if not case:
            raise RuntimeError("set KNOB_CASE")
        sys.path.insert(0, case)
        import case as kc
        cup = on_box(rot(kc.make_cup(), k.KEY_TURN))
        print("cup overlap: shell %.3f, base %.3f, frame %.3f" % (cup.common(shell).Volume, cup.common(base).Volume,
                                                                  cup.common(fr).Volume))
        print("cup to base %.1f, cup to shell %.1f (closest)" % (cup.distToShape(base)[0], cup.distToShape(shell.cut(
            axis_cyl(k.OPENING_D / 2 + 1, -FW - .5, 1, 0, 0)))[0]))
    except Exception as e:
        print("cup check skipped:", e)


if __name__ == "__main__":
    sh, ba = make_shell(), make_base()
    export(panel(sh), "box2x2-table-shell", True)   # front down
    export(ba, "box2x2-table-base")                 # base down, back wall up
    print("shell %.1f cm3, base %.1f cm3" % (sh.Volume / 1000, ba.Volume / 1000))
    check(sh, ba)
