# helm-panel-generator: specification

Status: draft 0.17, 2026-11-29. The quarter-turn pin and a 3x3 knob tile with frame and bezel are tested. Bezel screws are
dropped, the frame screws sit under tiles or come from behind. Those screws are not tried yet. A 2x2 knob tile and frame,
peg tiles and a 2x2 table box (one-piece shell, sliding base) are designed for test prints. Sizes are in mm.

Marks: **[D]** decided, **[P]** proposed, to be confirmed, **[T]** waits for a test print.

## 1. Purpose

A generator for 3D-printable helm panels. A layout file places elements (knobs, switches, sockets, blanks) on a 30 mm grid.
The script makes the STL files: one tile per element and one common frame that is screwed to the boat. The place is dry and
below deck.

A panel can also sit on a printed box (section 7), for places that should not be cut.

Not in scope for now: gauges and displays, outdoor use. The layout editor in `web/` writes the layout file of section 8,
online at https://boathacks.github.io/helm-panel-generator/ (design in `web/DESIGN.md`).

## 2. Grid and tiles

- **[D]** One unit is 30 x 30. An element is w x h units, width first.
- **[D]** Knob elements: 2x2 (60 x 60), 2x3 portrait (60 x 90), 3x2 landscape (90 x 60), 3x3 (90 x 90).
- **[D]** In the 2x3 and 3x2 the knob is centred. It always stays upright, with the 6 o'clock LED down.
- **[D]** 0.4 gap between tiles: a tile is 30 w - 0.4 by 30 h - 0.4.
- **[P]** Face 3.0 thick, small chamfer (0.4) on the front edge.
- **[P]** Tiles are flat at the back and lie on the frame, except for the pegs of `peg` tiles (section 3).

## 3. Tile fixing

- **[D]** From the front, at the tile corners. Fixing from behind was dropped, because it makes the panel too tall.
- **[P]** Position: 5 in from both cell edges at the four corners of the tile, so (+-25, +-25) on a 2x2. The holes of each
  cell are at (+-10, +-10) from the cell centre.
- **[D]** Two kinds, a setting for the whole panel because the holes differ:

| Setting | Tile | Frame |
|---|---|---|
| `lock` (default), printed quarter-turn pin | slot with countersink | slot and pocket |
| `m3`, countersunk M3x8 with hex nut | countersunk hole | 3.4 hole, hex pocket 5.7 x 2.8 at the back **[P]** |

Heat-set inserts and knurled M3 screws were considered and left out **[P]**.

### Peg tiles

- **[D]** For panels that come off often, for example while commissioning a system or during prototype work, a tile can have
  plain cylinders on its back instead of quarter-turn pins. They go into the frame slots of a `lock` panel. The tile is
  lifted off and put back without a tool, and its face has no pin holes. Set per tile with `"fixing": "peg"`.
- **[P]** Pegs at the pin places, 5.0 across (the round part of the slot, a setting), 2.4 long with a 0.4 chamfer at the tip.
  They end inside the frame floor (2.6), so they never reach the boat surface. The tile prints face down with the pegs up,
  without supports.
- **[P]** Only on `lock` panels for now. A peg tile can later be swapped for a pinned tile without changing the frame.
- **[T]** How firmly a peg tile holds, above all on an upright panel. If it falls out: pegs 0.1 larger, or small crush ribs.

### Quarter-turn pin

- **[D]** Printed pin with a knurled head and a coin slot. Coin slot **vertical is open, horizontal is closed**, as seen with
  the panel upright, on every pin of the panel.
- **[P]** The pin goes through a slot in tile and frame and is turned 90 degrees clockwise. The leading half of each lug slopes
  (0.8 high) and pulls the tile down, the flat half then presses on the flat pocket ceiling. Two ribs in the pocket wall make
  the click (inside radius 3.55, the lugs reach 3.7). Stops end the turn at both positions.
  **[D]** Tested: slight click, stays closed, stops hold, a coin is enough.
- **[P]** A cone under the head (radius 3.9 to 2.3, 1.6 high) sits in a countersink in the tile.
- **[D]** The slots go straight through the frame, without a skin to push out after printing.
- **[P]** The lugs are at 45 degrees to the coin slot, and all tile and frame slots point the same diagonal way. So one pin
  fits all corners, and a straight slot that would leave only about 1 to the tile edge is avoided.
- **[D]** Sizes, tested: shaft 4.6 in a 5.0 hole, lugs 7.4 across and 2.6 wide, slot 7.8 x 3.0, head 8.4 wide and 3 high,
  coin slot 2.2 wide and 1.5 deep, pocket 8.2 wide and 2.6 deep, floor 2.6, preload -0.10. Of the test pins (-0.10, 0.05,
  0.20) only -0.10 felt right, the others were too tight. The pin went in without trimming, the pocket ceiling did not sag.
  Dots on the head only mark test pins, the normal pin has none.
- Walls: 2.3 from the pocket to the 2x2 knob opening, 1.8 between neighbouring pockets. Heads of neighbouring tiles are 1.6
  apart, a head is 1.9 from the light ring.
- **[D]** Pins are printed upright on the tip, with a brim, filled and slow. They print well this way.
- Strength: one pin held a 1x1 tile firmly, it did not budge when pulled by hand. **[T]** Still to test: vibration and wear.

## 4. Frame

- **[D]** Lies on the boat surface, with one boat hole per device.
- **[D]** A plain chamfered bezel around the panel, without screws or caps. Countersunk screws in the bezel were tested and
  dropped.
- **[P]** The bezel is part of the frame: 8 wide **[D]**, sloping from the tile face down to 2.0 above the boat surface. Its inner
  edge keeps 0.2 to the tiles and hides their sides. A panel of w x h units is then 30 w + 16 by 30 h + 16.
- **[D]** The outer corners are rounded with the bezel width (8) as radius. At the corners the slope turns as a cone around the
  inner corner.
- **[D]** No frame screw is visible. Two kinds, a setting `mount` for the whole panel:

| Setting | Screw | Where |
|---|---|---|
| `front` (default **[P]**) | countersunk 3 (head 6.0) into the boat, sunk into the frame under a tile | free cells and the free strips of larger tiles |
| `rear` | M3 from behind the boat surface into a hex nut pocket at the back of the frame | as `front`, and under the bezel |

- **[P]** `front`: the screw sits where a tile covers it. To take the panel off, those tiles come off first. Room for a head
  (6.0) is in the middle of a free 1x1 cell or a blank tile (no window there), and in the strips beside the knob in 2x3, 3x2
  and 3x3 knob tiles, for example (0, +-39) from the centre of a 2x3. There is no room under a 2x2 knob tile (about 1.05 of
  frame at the edge middles, pin pockets in the corners) or where four tiles meet (the pockets leave about 3 to the point).
- **[P]** `rear`: needs access behind the boat surface. Nut pocket 5.7 x 2.8 as with `m3`. At the edge the nut is centred on the
  inner edge of the bezel, between the pin pockets, so it reaches about 3 under the slope, where the frame is still 5.6 high.
  Further out the slope gets too low for a 2.8 pocket. Next to a device opening, as on a 2x2 knob, the nut moves 3.0 out
  from the inner edge, keeping 1.2 to the opening and about 0.9 of plastic over the pocket. The blind hole above the nut
  then ends 4.0 above the boat surface, so that it stays under the slope. Screw length from the thickness of the boat surface. The
  panel comes off with its tiles in place.
- **[P]** The generator spreads at least 4 screws out to the panel edges, and some on every piece of a split frame. It stops
  with a clear message if `front` finds too few places, and suggests `rear`.
- **[D]** Universal hole pattern, cut per layout where devices need room. Blank areas keep their pattern for later.
- **[D]** Bed size is a setting. Larger frames are split into joined pieces.
- **[P]** Thickness 5.2, printed back down. Floor and pocket: 2.6 and 2.6 with `lock`, 2.4 and 2.8 with `m3`. A window of about 16 diameter in each free cell without a frame screw saves material.
- **[P]** Splits run only along grid lines and never through a device opening. Joint design is open.
- **[P]** Device opening for a knob 57.9. Two 2x2 knobs side by side leave a rib of 2.1.

Height from the boat surface to the tile face: 3.0 + 5.2 = **8.2**. An M3x8 ends 0.2 above the boat surface.

## 5. Knob element

One cup with integral light ring for all knob sizes. Cup, fits and device sizes come from `hardware/case/case.py` in
`BoatHacks/signalk-rotary-knob` (CC BY-SA 4.0).

| Value | Now | State |
|---|---|---|
| Grip over the crush ribs | 45.8 | fits, two gauges |
| Hole in the tile, ribs on the cup | 57.2, 57.4 | very good fit in a 3x3 tile, 1.2 wall of a 2x2 not tested |
| Light ring outside | 58.5 | gauge fits |
| Light ring inside (`RING_ID`) | 46.7 | was 46.5, the ring rubbed in one orientation, new value **[T]** |
| Rear rim to turning ring (`RING_H`) | 19.1 | gauge fits |
| Height clearance under the turning ring (`RING_GAP`) | 0.7 | was 0.5, new value **[T]** |
| Cup depth behind the face | 24.6 | follows from the above, cable not included |
| Light | | even enough on the gauge, uneven patches in a 2x2 tile, see open point 10 |

- A 2x2 tile has only 1.2 of wall beside the hole. **[T]** Fallback: cup glued in, or cup and tile in one piece.
- **[P]** Keys stay hidden under the light ring (0.4 reach) and move so that none is at 0, 90, 180 or 270 degrees. The cup
  must keep one common key pattern with the case, or a cup variant is made. To agree with the case. For now the tile turns
  the case pattern (90, 210, 330) by 15 degrees to 105, 225, 345, so the thinnest 2x2 wall is 1.19. The cup goes in turned
  by 15 degrees, and the knob is set upright in the cup by hand.
- The cup is 56.9 wide to 9.4 behind the face and narrows to 51.3 at 12.2. **[P]** Boat hole 57.9, as in the frame. Two 2x2
  knobs side by side would leave 2.1 between the boat holes, so one long hole may be better there.
- Two 2x2 knobs side by side leave 12.7 between the turning rings.

## 6. Other elements

All after the MVP, except the blank.

- **Blank [D]**: any w x h units, optional label.
- **Switches and buttons, sockets [D]**: toggle switches, push buttons, USB sockets and 12V sockets. One device per tile,
  fixed to the tile with its own nut, so it comes off with the tile. No indicator LEDs: a spare tile can be drilled for one.
- **[D]** The frame and the boat get one round opening per device, large enough for its body and nut. Splits never cut
  through a device tile.
- **[P]** Device sizes, for common marine parts, to check with real parts:

  | Device | `kind` | Hole in the tile | Through frame and boat | Room behind | Smallest tile |
  |---|---|---|---|---|---|
  | Toggle switch, 12 mm bushing | `toggle` | 12.2 | 16 | 30 | 1x1 |
  | Push button 12 | `button`, `d` 12 | 12.2 | 16 | 25 | 1x1 |
  | Push button 16 | `button`, `d` 16 | 16.2 | 22 | 30 | 2x1 |
  | Push button 19 | `button`, `d` 19 | 19.2 | 26 | 35 | 2x1 |
  | Push button 22 | `button`, `d` 22 | 22.2 | 30 | 40 | 2x2 |
  | USB socket, 1-1/8 in | `usb` | 29 | 36 | 55 | 2x2 |
  | 12V socket, 1-1/8 in | `12v` | 29 | 36 | 65 | 2x2 |

  "Room behind" includes terminals and wires. A box gets deep enough for it, as for the knob cup.
- **[P]** The opening a tile leaves in the frame: the cell less 2.1 (as the 57.9 knob opening in 60), and clear of the pin
  pockets at its corners. 1x1 16, 2x1 27.9, 2x2 57.9. A device fits a tile when its opening is not larger. Larger tiles
  are allowed, the device sits in the middle.
- **[P]** Labels on device tiles go below the device, as large as the space there allows.
- **[P]** Not done yet: a flat for the anti-turn tab of a toggle switch, and switch guards. Rocker switches (rectangular
  cutout) can follow as another `kind`.
- **Displays [D]**: a Waveshare 7.9 inch HDMI LCD (400 x 1280) with a Raspberry Pi 4B on its back, `kind`
  `waveshare-7.9`, on an 8x3 or 3x8 tile. The tile has a window over the active area and lies over the black border;
  the glass sits behind the tile, in the frame opening. Two printed brackets on the display's own M2.5 standoffs are
  screwed to two posts on the tile back, so the display comes off with the tile. Test piece: `testpieces/display79.py`.
- **[P]** Display sizes, from the Waveshare STEP model (not copied into this repository):

  | | Size |
  |---|---|
  | Glass | 208 x 69.8 |
  | Window in the tile | 192.08 x 61.4, the active area with 0.5 around it |
  | Opening through frame and boat | 212 x 73.8 (the glass with 2 around it), with ears 12 wide out to 227.2 for the bracket posts |
  | Room behind the surface | about 55, with right-angle plugs on the Pi |
  | Tile | 239.6 x 89.6, so the printer bed must be at least 240 long |

  The Pi cables (USB-C power on the long side, USB or Ethernet at the end) need right-angle plugs that stay inside the
  glass outline, so the unit passes through the opening from the front. 7x3 is too small: the opening would be larger
  than the cells under the tile.
- **[P]** A frame is not split through a display, so a panel with an 8x3 display needs a bed of 256 for its frame
  (240 + two 8 bezels) until frame joints are decided (open point 5).
- **Labels [D]**: selectable, engraved or flush in a second colour (a separate STL for the inlay).

## 7. Boxes

A box carries a panel where the boat surface should not be drilled or cut, for example a knob on a bulkhead.

- **[D]** The front wall of the box takes the place of the boat surface: device holes as in the drilling template, frame and
  tiles unchanged.
- **[D]** Two parts: a shell and a back plate. The shell includes the frame and all walls, so a box panel has no frame
  screws and `mount` does not apply. The tiles fix to it as usual.
- **[D]** Wall box: the back plate is put on the bulkhead first, with adhesive pads (VHB), small screws, or a strap or hose
  clamp, chosen per layout. Or the box hangs on a rail clamp instead (below).
- **[D]** Table box: a wedge, the panel face tilted by `angle` from the horizontal. Angle 0 is a flat box lying on its back.
  The back plate is the base.
- **[D]** Depth: a minimum from the deepest device and the cable bend, plus `extra_depth`. No mounts for boards inside.
- **[D]** The back plate slides into the shell on dovetails and ends with a slight click. No screws.
- **[P]** Table box: the base slides in from the back, through a slot along the bottom of the back wall, and ends flush
  with it. Dovetails on both sides and the front edge, 2 in over the 3.0 plate, 0.2 clearance. Two sprung tongues near the
  back carry a 0.6 nub each that clicks into a notch in the slot ceiling. A firm pull backwards opens it.
- **[D]** Wall box: the shell slides down onto the plate from above, with the slot in the top wall. The weight keeps it
  on, the click stops it lifting.
- **[D]** Cable exits: place and size per layout, for example 5 wide and 10 high at the bottom back. An exit at the edge
  where the plate goes in is open towards it, with a round top, so the cable is laid in before the plate slides under it.
- **[P]** Outline as the panel (30 w + 16, corners radius 8), so the box sides run on into the bezel. Walls 2.4, front wall
  2.4.
- **[P]** The shell prints standing on its open side, without supports: 45 degree fillets along the walls carry the
  underside of the face. They stay outside the device openings and the cable room. The frame's pin pocket ceilings print
  tilted by the box angle. **[T]**
- **[D]** Rail clamp (optional, per layout): the box is clamped onto a pipe or rail, for example a stanchion, a pushpit
  or a bimini frame. Wall box: on the back plate or the bottom wall. Table box: under the base or on the back wall. The
  pipe can run at any angle on that face. A wall box on a rail clamp has no other fixing.
- **[D]** The clamp is printed in two parts: a saddle screwed to the box from inside, and a cap. Two M5 bolts go across
  the pipe. Standard pipe sizes are 22, 25 and 38.
- **[P]** Clamp sizes: groove of the pipe diameter plus a 1.0 rubber strip all round, 30 along the pipe. Bolt centres 5
  out from the groove, 5 of plastic outside them, so the clamp is the pipe diameter + 22 wide (47 for a 25 pipe). Saddle 6
  under the groove, cap 5 over it, 2 gap between them so the bolts pull it tight. Pipe axis 6 + pipe radius + 1 out from
  the box (19.5 for a 25 pipe).
- **[P]** Bolts: M5 hex bolts, the heads sunk 3.5 into the saddle underside and held by the box. M5 nyloc nuts and
  washers on the cap, so the clamp is tightened on the pipe. Length rounded up to 5: M5x40 for 22, M5x45 for 25, M5x55 for
  38. The saddle is fixed with 2 M4x8 countersunk screws from inside the box, along the pipe 10 each side of the middle,
  into M4 nuts in pockets under the groove.
- **[P]** Order: saddle onto the plate or shell first (the screw heads are inside, so the box is not open from outside
  once closed), then the clamp onto the pipe, then the rest of the box. On a table box with the clamp on the back wall,
  the base still slides out under the pipe.
- **[P]** The saddle sits in the middle across the face, and in the middle of the free part along it, kept 2 from the
  edges and clear of any cable exit in that face. Saddle and cap both print flat side down with the groove up, no
  supports.
- **[P]** The cup reaches 16.4 behind the box front. Room for the cable bend: 15 behind the cup, to check with the real cable.
- **[P]** Small boxes: on a 2x2 table box the back wall is too low above a 10 high cable exit, and the bottom wall of a
  2x2 wall box is too short. The checks then name the angles that fit, or none. The base of a 2x2 table box takes a 22
  or 25 pipe at most angles.
- **[T]** First test: a 2x2 knob table box at 25 degrees with a 5 x 10 cable exit at the bottom back. Footprint 68.9 x 76,
  face centre 28.5 above the base, front edge 12.4 above the base (15.4 on the table), back edge 47.5 on the table. Shell
  69 cm3, base 10 cm3.

## 8. Layout file

**[P]** JSON, so that FreeCAD's Python (0.21, Python 3.8) reads it without extra packages and a web editor can write it.
Column and row count from 0 at the top left.

```json
{
  "format": 1,
  "name": "example",
  "grid": [4, 2],
  "fixing": "lock",
  "mount": "front",
  "bed": [220, 220],
  "elements": [
    {"type": "knob", "at": [0, 0], "size": [2, 2]},
    {"type": "blank", "at": [2, 0], "size": [2, 2],
     "label": {"text": "SPARE", "style": "engraved"}}
  ],
  "box": {"type": "table", "angle": 25, "extra_depth": 0,
          "cable": [{"at": "bottom-back", "w": 5, "h": 10}]}
}
```

- `fixing`: `lock` or `m3` for the panel. An element may set `"fixing": "peg"` on a `lock` panel.
- Element `type`: `knob`, `blank`, `switch`, `socket` or `display`. A switch has `kind` `toggle` or `button`, a button
  also `d` (12, 16, 19 or 22, default 16). A socket has `kind` `usb` or `12v`. A display has `kind` `waveshare-7.9`, size
  8x3 or 3x8. For example
  `{"type": "switch", "at": [4, 0], "size": [1, 1], "kind": "toggle"}`.
- `mount`: `front` or `rear`. Not used with a box.
- `box` (optional): `type` `wall` or `table`. Wall: `fix` `vhb`, `screws` or `strap`, left out with a `rail`. Table:
  `angle` in degrees.
  Both: `extra_depth`, `cable` exits with `at` (`bottom`, `left`, `right`, `top`, each with `-back` for the back edge) and `w` and `h`, or `d` for a round hole.
- `box.rail` (optional): `{"d": 25, "on": "back", "angle": 0}`. `d` the pipe diameter (16 to 40, a note when it is not
  22, 25 or 38). `on`: `back` (wall box back plate, table box back wall) or `bottom` (wall box bottom wall, table box
  base). `angle`: the pipe on that face, 0 side to side, 90 up and down (front to back under a table box, out from the
  bulkhead under a wall box), 0 to under 180, turning counter-clockwise as seen from outside, looking at that face.
- Cells without an element get no tile. The frame keeps its holes there.

The script stops with a clear message when:
- the file is not valid, or has an unknown format, type or setting
- elements overlap or leave the grid
- a knob has a size other than the four above
- a switch or socket has an unknown kind or button size, or its tile is too small for it (the message names the size)
- a display has an unknown kind or a tile size other than its own
- a tile is larger than the bed (tiles are printed in one piece)
- a frame needs a split that would cut a device opening
- `front` finds too few places for frame screws (panels without a box)
- a box cable exit does not fit, or the angle is outside 0 to 60
- a rail clamp does not fit its face at that pipe angle

## 9. Generator and output

```
<FreeCAD python> generate.py layout.json out/
```

- Files: one STL per different tile (knob, blank, each kind of device), the cup, the frame (or its pieces, or as part of the box shell), pins, inlays where used, box shell and back plate, rail clamp saddle and cap, and `parts.txt` with
  counts, screws and print orientation.
- A drilling template for the boat (SVG, 1:1) with screw holes and device holes. **[P]**
- Each element is one Python module with: its sizes, the tile cut, the frame cut, the boat hole, the extra parts.
- All sizes and fits in one settings file. Every solid is checked to be valid, and every mesh to be closed.

## 10. MVP

1. **[D]** 2x2 knob tile, blank tile, frame with bezel. The layout file above is the example.
2. **[P]** Test prints first: a 2x2 knob tile alone and one corner with M3 and nut pocket. Done: the quarter-turn pin corner,
   and a 3x3 knob tile on a frame with 8 bezel and four pins, with `front` screw holes and `rear` nut pockets (screws not tried).
3. **[P]** Done when the example prints without supports, goes together with both kinds of fixing, and a knob holds while it is
   pressed, turned and pulled.

Then: 2x3, 3x2 and 3x3 knobs, splitting, labels, switches and sockets, and later STL files in the web editor.

## 11. Open points

1. Frame screws: `front` countersink under a tile and `rear` nut pocket under the bezel. Printed on the 3x3 piece, not tried
   with screws and nuts yet.
2. Press fit in a 1.2 wall, 2.1 rib between two knobs. Both by test print.
3. Does the turning ring still rub with the new light ring values? Not printed yet.
4. Key pattern shared with the case (2x2 tiles turn it by 15 degrees for now).
5. Joint between frame pieces.
6. Switch and socket parts: sizes are proposed from common parts, not checked with real ones yet. Toggle anti-turn tab.
   Display tile: the Pi's standoff height and the plugs are not checked on the real unit yet.
7. Room behind the boat surface: the cup needs about 16.4 there, plus the cable.
8. Quarter-turn pin: vibration and wear. Fit, click, strength and ceiling sag are tested.
9. Boxes: cable bend room, dovetail fit and click, pin pocket ceilings printed tilted. Rail clamp: grip and twist under
   a knob turn, M4 heads in the 2.4 walls, no test print yet.
10. Light ring is uneven, with bright patches and a bright inner edge: BoatHacks/signalk-rotary-knob#18.

## 12. Licence

**[D]** Models: CC BY-SA 4.0. Generator code: Apache 2.0. Third-party models are not copied into the repository, and their
licences are named.
