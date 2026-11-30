# SPDX-License-Identifier: CC-BY-SA-4.0
"""8x3 tile for the Waveshare 7.9 inch HDMI LCD (400 x 1280) with a Raspberry Pi 4B on its back.

Three parts:
- tile: 8x3 cells, a window over the viewable area that covers part of the black glass border, quarter-turn pin slots at
  the corners as on every tile, and one screw post at each end on the back, beside the glass.
- bracket-a and bracket-b: flat plates, each screwed onto the two display corner standoffs at one end (M2.5) and onto
  the tile post at that end (M3 self-tapping). The posts are 0.3 short, so the screws pull the glass against the tile.
The display, the Pi and both brackets come off with the tile. The frame and the boat get a rectangular opening for the
glass with an ear at each end for the post.

Run with FreeCAD's Python. Sizes in mm. Tile coordinates as in testpiece.py: z = 0 is the tile face, +z points at the
user, x to the right, y up.
Display sizes from Waveshare's size drawing (glass 207.78 x 69.80, viewable 191.08 x 60.40, centred) and its 3D model
(standoffs). Pi 4B from the Raspberry Pi 4 mechanical drawing. Neither file is copied here. Set DISPLAY_STEP to
Waveshare's 0820-1.stp for the fit checks against the display.
"""
import math, os, sys
if os.name == "nt":
    sys.path.append(os.path.dirname(sys.executable))
import FreeCAD, Part
V = FreeCAD.Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from testpiece import cyl, box, rot, at, extrude, export, slot, U, GAP, TILE_T, FRAME_T, CONE_R, SHAFT_D

NX, NY = 8, 3
TX, TY = NX * U / 2 - GAP / 2, NY * U / 2 - GAP / 2        # 119.8, 44.8: tile edge
PX, PY = NX * U / 2 - 5, NY * U / 2 - 5                    # 115, 40: pin centres
ZB = -TILE_T - FRAME_T                                     # boat surface

GLASS_X, GLASS_Y = 208.0 / 2, 69.8 / 2                    # glass half sizes (drawing 207.78, model 208.0)
VIEW_X, VIEW_Y = 191.08 / 2, 60.40 / 2                    # viewable area
WIN = .5                                                   # window larger than the viewable area, each side
WIN_R, WIN_CH = 1.0, 1.2                                   # window corner radius, 45 degree chamfer on the face side
GLASS_TO_STANDOFF = 14.0                                   # glass front to the top of the display standoffs
STANDOFFS = [(68.9, -29.9), (68.9, 29.2), (-45.1, -29.9), (-45.1, 29.2)]   # display corner standoffs, seen from the front
PI_HOLES = [(29.1, 22.7), (29.1, -26.5), (-28.9, -26.5), (-29.1, 22.7)]    # the Pi sits on these, not used here

LOC_CLR, LOC_W, LOC_H, LOC_L = .3, 1.0, 1.2, 8.0          # glass locators at the corners, on the tile back
OPEN_CLR = 2.0                                             # frame opening and boat cutout: glass + this, each side
POST_X, POST_R, POST_PILOT = 109.0, 4.0, 2.5               # one post at each end, M3 self-tapping
PRELOAD = .3                                               # posts this much short of the standoff tops
EAR_Y, EAR_CLR = 6.0, .6                                   # opening ears for the posts
BR_T, BR_W = 3.0, 8.0                                      # bracket thickness, arm width
M25_CLR, M3_CLR, HEAD_R = 2.8, 3.4, 3.2                    # holes, and room for the screw heads

Z_GLASS = -TILE_T                                          # glass front against the tile back
Z_STAND = Z_GLASS - GLASS_TO_STANDOFF                      # -17.0, top of the standoffs
Z_POST = Z_STAND + PRELOAD                                 # end of the posts


def rrect(hx, hy, r, z0, z1):
    b = box(-hx, hx, -hy, hy, z0, z1)
    return b.makeFillet(r, [e for e in b.Edges if abs(e.tangentAt(e.FirstParameter).z) > .9])


def opening(z0, z1):
    """Frame opening and boat cutout: glass + OPEN_CLR, and an ear at each end around the post."""
    o = rrect(GLASS_X + OPEN_CLR, GLASS_Y + OPEN_CLR, 2.0, z0, z1)
    for sx in (-1, 1):
        xa, xb = sorted((sx * (GLASS_X + 1), sx * (POST_X + POST_R + EAR_CLR)))
        o = o.fuse(box(xa, xb, -EAR_Y, EAR_Y, z0, z1))
    return o.removeSplitter()


def make_tile():
    t = box(-TX, TX, -TY, TY, -TILE_T, 0)
    t = t.makeChamfer(.4, [e for e in t.Edges if e.BoundBox.ZMin > -.01])
    wx, wy = VIEW_X + WIN, VIEW_Y + WIN
    t = t.cut(rrect(wx, wy, WIN_R, -TILE_T - 1, 1))
    # 45 degree chamfer round the window on the face side, so the screen edge is seen from an angle
    ch = [e for e in t.Edges if abs(e.BoundBox.ZMax) < 1e-6 and abs(e.BoundBox.ZMin) < 1e-6
          and e.BoundBox.XMax <= wx + .01 and e.BoundBox.XMin >= -wx - .01
          and e.BoundBox.YMax <= wy + .01 and e.BoundBox.YMin >= -wy - .01]
    t = t.makeChamfer(WIN_CH, ch)
    # pin slots as on every tile
    h = CONE_R - SHAFT_D / 2
    for x in (-PX, PX):
        for y in (-PY, PY):
            t = t.cut(at(slot(-9, 5), x, y))
            t = t.cut(Part.makeCone(SHAFT_D / 2, CONE_R, h, V(x, y, -h)))
    # glass locators: an L at each corner, 1.2 high, 0.3 clear of the glass
    gx, gy = GLASS_X + LOC_CLR, GLASS_Y + LOC_CLR
    for sx in (-1, 1):
        for sy in (-1, 1):
            xa, xb = sorted((sx * gx, sx * (gx + LOC_W)))
            ya, yb = sorted((sy * gy, sy * (gy + LOC_W)))
            xl0, xl1 = sorted((sx * (gx + LOC_W), sx * (gx - LOC_L)))
            yl0, yl1 = sorted((sy * (gy + LOC_W), sy * (gy - LOC_L)))
            t = t.fuse(box(xa, xb, yl0, yl1, Z_GLASS - LOC_H, Z_GLASS + .01))
            t = t.fuse(box(xl0, xl1, ya, yb, Z_GLASS - LOC_H, Z_GLASS + .01))
    # screw posts beside the glass ends
    for sx in (-1, 1):
        t = t.fuse(cyl(POST_R, Z_POST, Z_GLASS + .01, sx * POST_X, 0))
        t = t.cut(cyl(POST_PILOT / 2, Z_POST - 1, Z_POST + 12, sx * POST_X, 0))
    return t.removeSplitter()


def arm(p, q, w, z0, z1):
    """A flat bar of width w with round ends from p to q (x, y)."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    L = math.hypot(dx, dy)
    b = box(0, L, -w / 2, w / 2, z0, z1)
    b = rot(b, math.degrees(math.atan2(dy, dx)))
    b.translate(V(p[0], p[1], 0))
    return b.fuse(cyl(w / 2, z0, z1, *p)).fuse(cyl(w / 2, z0, z1, *q))


def make_bracket(sx):
    """Bracket at one end (sx = +1 right, -1 left, seen from the front): two standoffs and the post at that end."""
    z0, z1 = Z_STAND - BR_T, Z_STAND
    st = [p for p in STANDOFFS if p[0] * sx > 0]
    post = (sx * POST_X, 0)
    b = arm(st[0], st[1], BR_W, z0, z1)
    for p in st:
        b = b.fuse(arm(p, post, BR_W, z0, z1))
    for p in st:
        b = b.cut(cyl(M25_CLR / 2, z0 - 1, z1 + 1, *p))
    b = b.cut(cyl(M3_CLR / 2, z0 - 1, z1 + 1, *post))
    return b.removeSplitter()


def display_shape():
    """Waveshare's model in tile coordinates: its glass front on the tile back, its back towards -z."""
    path = os.environ.get("DISPLAY_STEP")
    if not path:
        return None
    s = Part.Shape(); s.read(path)
    s.rotate(V(0, 0, 0), V(0, 1, 0), 180)          # model z points to the back, its glass front at z -3.67
    s.translate(V(0, 0, Z_GLASS - 3.67))
    return s


def pi_shape(lift):
    """Rough Pi 4B: board and the USB and Ethernet block, board underside `lift` behind the standoff tops.
    Seen from the front: USB and Ethernet end to the right, power and HDMI edge at the top (matches the display's HDMI)."""
    zb = Z_STAND - lift                       # underside of the board
    # Pi drawing coordinates (px, py) to tile coordinates, hole centre (32.5, 28) on the Pi hole centre
    hx = sum(p[0] for p in PI_HOLES) / 4; hy = sum(p[1] for p in PI_HOLES) / 4
    tx = lambda px: hx + (px - 32.5)
    ty = lambda py: hy - (py - 28.0)
    ys = sorted((ty(0), ty(56)))
    board = box(tx(0), tx(85), ys[0], ys[1], zb - 1.4, zb)
    ports = box(tx(64), tx(87.5), ty(53.5), ty(2), zb - 1.4 - 16.0, zb - 1.4)
    return board.fuse(ports), (tx(0), tx(85), ys[0], ys[1], zb - 1.4 - 16.0)


def check(tile, brs):
    print("tile %.1f x %.1f, window %.2f x %.2f, lip over the black border %.2f at the ends, %.2f top and bottom" % (
        2 * TX, 2 * TY, 2 * (VIEW_X + WIN), 2 * (VIEW_Y + WIN), GLASS_X - VIEW_X - WIN, GLASS_Y - VIEW_Y - WIN))
    o = opening(ZB - 1, -TILE_T)
    ob = o.BoundBox
    print("frame opening and boat cutout %.1f x %.1f, with ears to %.1f" % (2 * (GLASS_X + OPEN_CLR), 2 * (GLASS_Y + OPEN_CLR), ob.XLength))
    pins = min(math.hypot(PX - x, PY - y) for x, y in ((GLASS_X + OPEN_CLR, GLASS_Y + OPEN_CLR), (POST_X + POST_R + EAR_CLR, EAR_Y)))
    print("opening corner or ear to the nearest pin centre %.1f (pin pocket radius 4.1)" % pins)
    print("tile rests on the frame: %.1f at the ends, %.1f along the long sides" % (TX - ob.XMax, TY - (GLASS_Y + OPEN_CLR)))
    print("posts inside the opening: %s" % all(o.common(cyl(POST_R, ZB, -TILE_T, sx * POST_X, 0)).Volume > POST_R ** 2 * 3 * (FRAME_T - .1) for sx in (-1, 1)))
    for b, n in zip(brs, "ab"):
        bb = b.BoundBox
        print("bracket-%s %.1f x %.1f x %.1f, x %.1f..%.1f" % (n, bb.XLength, bb.YLength, bb.ZLength, bb.XMin, bb.XMax))
    d = display_shape()
    if d is None:
        print("display checks skipped: set DISPLAY_STEP")
        return
    # parts that only touch give a flat common, so move the tile 0.02 towards the user first
    print("display overlap (touching faces left out): tile %.3f, bracket-a %.3f, bracket-b %.3f" % (
        d.common(tile.translated(V(0, 0, .02))).Volume, d.common(brs[0]).Volume, d.common(brs[1]).Volume))
    db = d.BoundBox
    print("display back %.2f behind the glass front, %.2f behind the boat surface" % (Z_GLASS - db.ZMin, ZB - db.ZMin))
    gl = d.common(box(-200, 200, -100, 100, Z_GLASS - 1.4, Z_GLASS))
    print("display front inside the locators: x %.2f..%.2f y %.2f..%.2f" % (gl.BoundBox.XMin, gl.BoundBox.XMax, gl.BoundBox.YMin, gl.BoundBox.YMax))
    hdmi = d.common(box(-200, 200, -100, 100, db.ZMin - 1, Z_STAND - .01))
    print("display parts behind the standoff tops: %.0f mm3, deepest %.2f behind them (the Pi must clear this)" % (
        hdmi.Volume, Z_STAND - hdmi.BoundBox.ZMin if hdmi.Volume > 0 else 0))
    lift = (Z_STAND - hdmi.BoundBox.ZMin + .5) if hdmi.Volume > 0 else 0
    pi, (x0, x1, y0, y1, ztop) = pi_shape(lift)
    print("Pi 4B, lowest it can sit: board underside %.1f behind the standoff tops; x %.1f..%.1f y %.1f..%.1f" % (lift, x0, x1, y0, y1))
    print("Pi overlap: display %.3f, bracket-a %.3f, bracket-b %.3f" % (d.common(pi).Volume, pi.common(brs[0]).Volume, pi.common(brs[1]).Volume))
    print("Pi USB ports to the nearest bracket %.1f" % min(pi.distToShape(b)[0] for b in brs))
    print("Pi top of the USB ports %.1f behind the glass front, %.1f behind the boat surface" % (Z_GLASS - ztop, ZB - ztop))


if __name__ == "__main__":
    tile = make_tile()
    brs = [make_bracket(1), make_bracket(-1)]
    export(tile, "display79-tile", flip=True)     # face down
    export(brs[0], "display79-bracket-a")           # flat, either side down
    export(brs[1], "display79-bracket-b")
    print("tile %.1f cm3, brackets %.1f and %.1f cm3" % (tile.Volume / 1000, brs[0].Volume / 1000, brs[1].Volume / 1000))
    check(tile, brs)
