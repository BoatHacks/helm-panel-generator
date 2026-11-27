# SPDX-License-Identifier: CC-BY-SA-4.0
"""2x2 knob table box for helm-panel-generator: a wedge with the panel face tilted by ANGLE.

Two parts:
- shell: the knob2x2 frame, the tilted front wall under it, the low front side, left, right and back walls, all one
  print. Printed standing on its open bottom, so the underside of the tilted face has 45 degree fillets along the
  walls and needs no supports.
- plate: the bottom plate. It slides in from the back through a slot at the bottom of the back wall, on dovetails
  along both sides and the front. At the end of the travel a nub on a sprung tongue clicks lightly into a notch in
  the slot ceiling. Both nub sides are 45 degrees, so a firm pull backwards opens the box again.

Run with FreeCAD's Python. Sizes in mm.
World: X points to the back (away from the user), Y sideways, Z up, z = 0 is the top of the bottom plate,
z = -BT is the table.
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
from testpiece import cyl, box, rot, at, extrude, export
import knob2x2 as k

ANGLE = 25.0
EXTRA_DEPTH = 0.0
HALF, CORNER = k.BO, k.BZ      # 38, 8: the panel outline
W, FW, BT = 2.4, 2.4, 3.0      # walls, front wall, bottom plate
PANEL_H = -k.ZB                # 8.2 from the box face to the tile face
CUP_REACH = 24.6 - PANEL_H     # 16.4 behind the box face
CUP_R = 25.65                  # cup tube outside radius
CABLE_ROOM = 15.0              # behind the cup, along its axis
CABLE_W, CABLE_H = 5.0, 10.0   # cable exit in the back wall, height above the plate, round top
CLR = .2                       # sliding clearance

# fillets under the tilted face, size below the face at the wall (sides, front, back)
FILLET_SIDE, FILLET_FRONT, FILLET_BACK = 20.0, 6.0, 15.5

# bottom plate: dovetail edges, 2 in over its 3 thickness (34 degrees from upright)
PLATE_Y, DOVE, PLATE_FRONT = 29.0, 2.0, 30.0   # half width and front edge at the top face
TONGUE_Y, TONGUE_W, TONGUE_L, TONGUE_T, SLIT = 15.0, 7.0, 14.0, 1.8, .8
NUB_H, NUB_TOP, NUB_W = .6, .6, 5.0            # nub on the tongue, 45 degrees both sides

a = math.radians(ANGLE)
CA, SA, TA = math.cos(a), math.sin(a), math.tan(a)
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


def halfspace(p, n):
    """Everything on the side of the plane through p that n points to (within 500)."""
    b = box(-500, 500, -500, 500, 0, 500)
    b.Placement = FreeCAD.Placement(p, FreeCAD.Rotation(V(0, 0, 1), n))
    return b


def slab(x0, x1, y, z0, z1):
    return box(x0, x1, -y, y, z0, z1)


def loft(lo, hi):
    """Solid between two rectangles (x0, x1, half y, z), lower and upper."""
    ws = [Part.makePolygon([V(x0, -y, z), V(x1, -y, z), V(x1, y, z), V(x0, y, z), V(x0, -y, z)])
          for x0, x1, y, z in (lo, hi)]
    return Part.makeLoft(ws, True, True)


XO = HALF * CA                 # outer back wall (flat part)
XI = XO - W                    # inner back wall
YI = HALF - W                  # inner side wall
NUB_X = XO - W / 2             # nub and notch in the middle of the back wall
INNER = outline(HALF - W, HALF - W / CA, CORNER - W)


def ceiling(x):
    """Height of the underside of the tilted face above x (world)."""
    c = wpt(0, 0, -FW)
    return c.z + (x - c.x) * TA


def plate_shape(c=0.0, back=None):
    """The bottom plate, grown by c on its sliding faces (for the cut in the shell)."""
    back = XO if back is None else back
    d = DOVE * (BT + 1) / BT
    return loft((-PLATE_FRONT + d - c, back, PLATE_Y - d + c, -BT - 1),
                (-PLATE_FRONT - c, back, PLATE_Y + c, 0 + c)) if c else \
        loft((-PLATE_FRONT + DOVE, back, PLATE_Y - DOVE, -BT), (-PLATE_FRONT, back, PLATE_Y, 0))


def nub(grow=0.0):
    x0 = NUB_X - NUB_TOP / 2
    x1 = NUB_X + NUB_TOP / 2
    h = NUB_H + grow
    pts = [(x0 - h - grow, 0), (x0 - grow, h), (x1 + grow, h), (x1 + h + grow, 0)]
    out = []
    for sy in (-1, 1):
        y = sy * TONGUE_Y
        out.append(extrude([V(x, y - NUB_W / 2 - grow, z) for x, z in pts], V(0, NUB_W + 2 * grow, 0)))
    return out


def make_shell():
    outer = prism(outline(HALF, HALF, CORNER)).common(zband(-BT, 300))
    cavity = prism(INNER).common(below(-FW)).common(zband(-BT - 1, 300))
    s = outer.cut(cavity)
    inner = prism(INNER)
    # 45 degree fillets under the face, along each wall
    t = ceiling(0)
    fil = [halfspace(V(0, sy * YI, t - FILLET_SIDE), V(-TA, sy, 1)) for sy in (-1, 1)]
    xf = -(XO - W)
    fil.append(halfspace(V(xf, 0, ceiling(xf) - FILLET_FRONT), V(-1, 0, 1)))
    fil.append(halfspace(V(XI, 0, ceiling(XI) - FILLET_BACK), V(1, 0, 1)))
    under = inner.common(below(-FW + .01)).common(zband(0, 300))
    bore = axis_cyl(k.OPENING_D / 2, -80, 1, 0, 0)       # keeps the fillets off the cup and its cable room
    s = s.fuse([under.common(f).cut(bore) for f in fil])
    # bottom rails: fill the plate level, then a 45 degree chamfer up to the walls
    rails = inner.common(zband(-BT, 0))
    ch = YI - PLATE_Y
    rails = rails.fuse(inner.common(zband(0, ch)).cut(
        loft((-PLATE_FRONT, 300, PLATE_Y, 0), (-PLATE_FRONT - ch, 300, PLATE_Y + ch, ch))))
    s = s.fuse(rails)
    # the frame on the face, without the nut pockets of the screwed version
    s = s.fuse(on_box(k.make_frame(rear=False)))
    # device opening, plate slot and dovetails, click notch, cable exit
    s = s.cut(axis_cyl(k.OPENING_D / 2, -FW - 1, 1, 0, 0))
    s = s.cut(plate_shape(CLR, 300))
    for n in nub(.15):
        s = s.cut(n.translated(V(0, 0, CLR)))
    r = CABLE_W / 2
    s = s.cut(box(XI - 1, XO + 1, -r, r, -1, CABLE_H - r))
    s = s.cut(Part.makeCylinder(r, W + 2, V(XI - 1, 0, CABLE_H - r), V(1, 0, 0)))
    return s.removeSplitter()


def make_plate():
    p = plate_shape()
    root = XO - TONGUE_L
    for sy in (-1, 1):
        y0, y1 = sy * TONGUE_Y - TONGUE_W / 2, sy * TONGUE_Y + TONGUE_W / 2
        p = p.cut(box(root, XO + 1, y0 - SLIT, y0, -BT - 1, 1))
        p = p.cut(box(root, XO + 1, y1, y1 + SLIT, -BT - 1, 1))
        p = p.cut(box(root, XO + 1, y0 - .01, y1 + .01, -BT - 1, -TONGUE_T))   # thin tongue, free below
    p = p.fuse(nub())
    return p.removeSplitter()


def on_box(s):
    """A part in tile coordinates (z = 0 tile face) placed on the box."""
    c = s.copy(); c.translate(V(0, 0, PANEL_H)); return world(c)


def overhangs(s, limit=45.0, skip_z=None):
    """Area of faces that face down more steeply than limit from upright, by height band (mesh)."""
    import Mesh
    m = Mesh.Mesh(s.tessellate(.05))
    c = -math.cos(math.radians(limit))
    bad = {}
    for f in m.Facets:
        n = f.Normal
        z = sum(p[2] for p in f.Points) / 3
        if n.z < c - 1e-3 and not (skip_z is not None and abs(z - skip_z) < .01):
            key = round(z)
            bad[key] = bad.get(key, 0) + f.Area
    return bad


def check(shell, plate):
    ti = on_box(k.make_tile())
    print("overlap shell-plate %.3f, tile-shell %.3f" % (shell.common(plate).Volume, ti.common(shell).Volume))
    lo, hi = wpt(0, -HALF), wpt(0, HALF)
    print("face centre %.1f above the plate, front edge %.1f, back edge %.1f; footprint %.1f x %.1f; height %.1f above "
          "the table" % (CZ, lo.z, hi.z, 2 * XO, 2 * HALF, hi.z + BT))
    # plate held: drop it by 0.5 and it must hit the shell
    print("plate dropped 0.5 hits the shell: %.2f" % plate.translated(V(0, 0, -.5)).common(shell).Volume)
    print("plate pushed 0.5 further in hits the shell: %.2f" % plate.translated(V(-.5, 0, 0)).common(shell).Volume)
    # nub rides under the slot ceiling for the last part of the travel: tongue bend
    print("tongue bend when the nub passes the wall: %.2f (strain %.1f %%)" % (
        NUB_H - CLR, 150 * TONGUE_T * (NUB_H - CLR) / TONGUE_L ** 2))
    o = overhangs(shell, skip_z=-BT)
    tot = sum(o.values())
    print("shell faces steeper than 45 degrees down: %.0f mm2 %s" % (
        tot, ", ".join("z%d:%.0f" % kv for kv in sorted(o.items()) if kv[1] > 2)))
    case = os.environ.get("KNOB_CASE")
    try:
        if not case:
            raise RuntimeError("set KNOB_CASE")
        sys.path.insert(0, case)
        import case as kc
        cup = on_box(rot(kc.make_cup(), k.KEY_TURN))
        print("cup overlap: shell %.3f, plate %.3f" % (cup.common(shell).Volume, cup.common(plate).Volume))
        print("cup to plate %.1f, cup to shell below the face %.1f (closest)" % (
            cup.distToShape(plate)[0], cup.distToShape(shell.common(below(-FW - .5)))[0]))
    except Exception as e:
        print("cup check skipped:", e)


if __name__ == "__main__":
    sh, pl = make_shell(), make_plate()
    export(sh, "box2x2-table-shell")               # standing on its open bottom
    export(pl, "box2x2-table-plate")               # as it is, flat side down
    print("shell %.1f cm3, plate %.1f cm3" % (sh.Volume / 1000, pl.Volume / 1000))
    check(sh, pl)
