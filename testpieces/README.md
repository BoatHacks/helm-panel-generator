# Test pieces for helm-panel-generator

Scripts and print files for the test prints behind the spec. Run the scripts with FreeCAD's Python (0.21), they write to `stl/`.
All prints in PETG, 0.4 nozzle, 0.2 layers, no supports.

Models CC BY-SA 4.0. The knob cup and its key pattern come from `hardware/case/case.py` in BoatHacks/signalk-rotary-knob,
which is only read for the checks and not copied here.

## Pin and bezel screw test piece (`testpiece.py`, 2026-11-25)

Printed and tested. The one-dot pin (preload -0.10) felt good, the others were too tight. Small click when closing, a coin
was enough, the tile held firmly. The countersunk bezel screws and caps were dropped, the frame is now fixed under the tiles
or from behind (spec section 4).

| File | Count | Print |
|---|---|---|
| `stl/frame-corner.stl` | 1 | as it is, back down |
| `stl/tile-1x1.stl` | 1 | as it is, face down |
| `stl/pin-loose.stl`, `pin-nominal.stl`, `pin-tight.stl` | 2 each | as they are, tip down, with a brim, 100 % filled, slow |
| `stl/cap.stl` | 2 | as it is, with a brim |

1. Check that the pocket ceilings behind the slots did not sag, trim strings with a knife.
2. Lay the tile on the frame. Its slots run the same diagonal way as the frame's slots (bottom left to top right, with
   the two bezel sides at the left and at the bottom).
3. Push a pin in with the coin slot vertical, turn it 90 degrees clockwise to horizontal. Pins have 1 dot (loose), 2 (nominal)
   or 3 (tight).
4. Screw the frame to a piece of wood with 3 mm countersunk screws (head up to 6 mm) and press the caps in, low side outwards.

## 3x3 knob test piece (`knob3x3.py`, 2026-11-26)

Printed and tested: tile and frame fit well, the cup fits. Screws and nuts not tested yet.
Spec draft 0.9. Builds on `testpiece.py` (pin, slot, pocket). Run with `KNOB_CASE=<folder with case.py>` for the cup checks.

| File | Count | Print |
|---|---|---|
| `stl/knob3x3-tile.stl` | 1 | face down, 89.6 x 89.6 x 3.0 |
| `stl/knob3x3-frame.stl` | 1 | back down, 106 x 106 x 8.2, about 43 cm3 |
| `stl/pin.stl` | 4 | preload -0.10, no dot, upright on the tip, brim |
| cup | 1 | `gauge-45.8` from the case, as printed |

- Tile: 57.2 hole with the case's three key slots (90, 210, 330), pin slots at (+-40, +-40).
- Frame: 57.9 opening, 8 bezel with rounded outer corners (radius 8), pin pockets, `front` countersunk 3 screws at (0, +-38) under the tile, `rear` nut pockets
  5.7 x 2.8 at (+-45, 0) on the inner edge of the bezel, blind 3.4 hole to 4.6 above the boat surface.
- Checks: all valid and closed, no overlap of frame, tile and closed pins, cup touches the tile only at its crush ribs.

## 2x2 knob test piece (`knob2x2.py`, 2026-11-26)

| File | Count | Print |
|---|---|---|
| `stl/knob2x2-tile.stl` | 1 | face down, 59.6 x 59.6 x 3.0 |
| `stl/knob2x2-frame.stl` | 1 | back down, 76 x 76 x 8.2, 14.5 cm3 |
| `stl/pin.stl` | 4 | as for 3x3 |
| cup | 1 | `gauge-45.8` from the case |

Not tested yet.

- Tile: 57.2 hole, 1.2 wall at the sides (thinnest 1.19 beside a key slot). Key slots turned by 15 degrees to 105, 225, 345, so
  none is on an axis. The cup goes in turned 15 degrees, the knob is set upright in the cup.
- Frame: 57.9 opening, 8 bezel with rounded corners, pins at (+-25, +-25). No room for `front` screws, so four `rear` nut
  pockets 5.7 x 2.8 at (+-33, 0) and (0, +-33): 3.0 outside the bezel inner edge, 1.2 from the opening, 0.87 of plastic over
  the pocket at its outer flat. Blind 3.4 hole to 4.0 above the boat surface (4.6 would break through the slope).
- Checks: all valid and closed, no overlap of frame, tile, closed pins and cup (cup touches the tile at its crush ribs only).

## 2x2 knob peg tiles (`knob2x2peg.py`, 2026-11-26)

Three tiles like `knob2x2-tile`, but with plain pegs on the back instead of pin slots. They fit `knob2x2-frame`.
`stl/knob2x2-peg-4.8.stl` (1 dot), `-4.9` (2 dots), `-5.0` (3 dots), dots on the back at the bottom edge. Print face down,
pegs up. Not tested yet. Pegs 2.4 long with a 0.4 chamfer, the tip ends 0.2 above the pocket ceiling, inside the frame floor.

## 2x2 knob table box, 25 degrees (`box2x2.py`, 2026-11-27)

Spec draft 0.13, section 7, changed after Tobi's review: the frame and the back wall are part of the shell, the bottom
plate slides in. Not tested yet. Goes with `knob2x2-tile` (or a peg tile), the cup and four pins.

| File | Count | Print |
|---|---|---|
| `stl/box2x2-table-shell.stl` | 1 | standing on its open bottom, as it is, no supports, 69 cm3 |
| `stl/box2x2-table-plate.stl` | 1 | as it is, flat side down, 10 cm3 |

No screws.

- Footprint 68.9 x 76, 47.5 high at the back edge of the face (on the table). Face centre 28.5 above the plate, front edge
  12.4 above the plate (15.4 on the table). 15 of cable room along the cup axis.
- Shell: the knob2x2 frame (no nut pockets), the tilted face, front, side and back walls in one piece. Under the face,
  45 degree fillets along every wall carry it, so it prints standing without supports. They stay outside the device
  opening, so the cup keeps its room (1.6 at the closest).
- Plate: slides in from the back through a slot along the bottom of the back wall and ends flush with it. Its sides and
  front edge are dovetails (2 in over the 3 thickness) in rails at the bottom of the walls, so it cannot drop out. Two
  sprung tongues near the back carry a 0.6 nub each that clicks into a notch in the slot ceiling for the last 1 mm. Pull the
  plate back firmly to open.
- Cable exit 5 wide and 10 high in the middle of the back wall, open at the bottom: lay the cable in, then slide the
  plate under it.
- Assembly: pins and tile on the face, cup in, cable through the exit, plate in until it clicks.
- Checks: no overlap of shell, plate, tile and cup. The plate dropped or pushed 0.5 further hits the shell.
- Things to look at after printing:
  - the pin pocket ceilings: they print tilted 25 degrees, about 10 mm2 each without support, and they carry the pin lugs
  - the bridge over the plate slot (58 wide)
  - how firm the click is, and the sliding fit (0.2 clearance)
- Wall boxes (not built yet): there the plate is fixed to the bulkhead first and the shell slides down onto it, with
  the slot in the top wall. The weight then keeps the shell on, and the click only stops it from lifting.

![box2x2 sections](box2x2.png)

## 7.9 inch display tile, 8x3 (`display79.py`, 2026-11-29)

For the Waveshare 7.9 inch HDMI LCD (400 x 1280, glass 207.78 x 69.80) with a Raspberry Pi 4B on its back. Spec draft
0.16, section 6. Not printed yet.

| File | Count | Print |
|---|---|---|
| `stl/display79-tile.stl` | 1 | as it is, face down, posts up. 239.6 long: needs a bed of at least 240 |
| `stl/display79-bracket-a.stl` | 1 | flat, the end with the Pi's USB and Ethernet ports |
| `stl/display79-bracket-b.stl` | 1 | flat, the other end |

Buy: 4 M2.5x6 screws (brackets onto the display corner standoffs), 2 M3x10 self-tapping screws (brackets onto the tile
posts), 4 quarter-turn pins as for any tile.

1. Lay the tile face down, put the display glass down into the four corner locators.
2. Screw each bracket onto the two display standoffs at its end with M2.5, then onto the tile post with M3. The posts are
   0.3 short, so the screws pull the glass against the tile. Do not overtighten the M3 into the post.
3. Plug the cables into the Pi before the tile goes into the panel: the unit passes through the opening only with plugs
   that stay inside the glass outline. Use a right-angle USB-C plug that points straight back for power, and short or
   right-angle plugs for USB and Ethernet.

Sizes, from Waveshare's size drawing and 3D model (not copied here) and the Raspberry Pi 4 mechanical drawing:
- window 192.08 x 61.40 (viewable area + 0.5 each side), 1.2 chamfer on the face side; the tile covers 7.96 of the black
  border at the ends and 4.20 at top and bottom
- frame opening and boat cutout 212.0 x 73.8 (glass + 2.0 each side) with an ear at each end for the post, 227.2 over
  the ears; 9.5 from the pin centres, the tile rests 6.2 on the frame at the ends and 7.9 along the sides
- display back 16.0 behind the glass front. The Pi's lowest place is 2.5 behind the display standoff tops (its HDMI port
  sticks out 2.0 there), so the top of its USB ports is 33.9 behind the glass front, 28.7 behind the boat surface. With
  right-angle plugs and cables, allow about 55 behind the boat surface
- seen from the front the Pi's USB and Ethernet end is on the right, 8.6 from bracket-a, and its power and HDMI edge at
  the top, next to the display's HDMI port. The plugs in the USB ports pass about 0.9 behind bracket-a

Things to check:
- that the Pi's standoffs as supplied put it where the checks assume (the 3D model has no Pi)
- the hold of the M3 self-tapping screws in the posts
- that 4 pins hold the tile with display and Pi (about 420 g)
