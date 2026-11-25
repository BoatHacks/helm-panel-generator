# helm-panel-generator: specification

Status: draft 0.8, 2026-11-25. A test piece (pin, pocket, bezel screw, cap) is designed, not tested. Sizes are in mm.

Marks: **[D]** decided, **[P]** proposed, to be confirmed, **[T]** waits for a test print.

## 1. Purpose

A generator for 3D-printable helm panels. A layout file places elements (knobs, switches, sockets, blanks) on a 30 mm grid.
The script makes the STL files: one tile per element and one common frame that is screwed to the boat. The place is dry and
below deck.

Not in scope for now: web editor, gauges and displays, outdoor use.

## 2. Grid and tiles

- **[D]** One unit is 30 x 30. An element is w x h units, width first.
- **[D]** Knob elements: 2x2 (60 x 60), 2x3 portrait (60 x 90), 3x2 landscape (90 x 60), 3x3 (90 x 90).
- **[D]** In the 2x3 and 3x2 the knob is centred. It always stays upright, with the 6 o'clock LED down.
- **[D]** 0.4 gap between tiles: a tile is 30 w - 0.4 by 30 h - 0.4.
- **[P]** Face 3.0 thick, small chamfer (0.4) on the front edge.
- **[P]** Tiles are flat at the back and lie on the frame.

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

### Quarter-turn pin

- **[D]** Printed pin with a knurled head and a coin slot. Coin slot **vertical is open, horizontal is closed**, as seen with
  the panel upright, on every pin of the panel.
- **[P]** The pin goes through a slot in tile and frame and is turned 90 degrees clockwise. The leading half of each lug slopes
  (0.8 high) and pulls the tile down, the flat half then presses on the flat pocket ceiling. Two ribs in the pocket wall make
  the click (inside radius 3.55, the lugs reach 3.7). Stops end the turn at both positions.
- **[P]** A cone under the head (radius 3.9 to 2.3, 1.6 high) sits in a countersink in the tile.
- **[D]** The slots go straight through the frame, without a skin to push out after printing.
- **[P]** The lugs are at 45 degrees to the coin slot, and all tile and frame slots point the same diagonal way. So one pin
  fits all corners, and a straight slot that would leave only about 1 to the tile edge is avoided.
- **[P]** Sizes, all **[T]**: shaft 4.6 in a 5.0 hole, lugs 7.4 across and 2.6 wide, slot 7.8 x 3.0, head 8.4 wide and 3 high,
  coin slot 2.2 wide and 1.5 deep, pocket 8.2 wide and 2.6 deep, floor 2.6, preload 0.05 (test pins: -0.10, 0.05, 0.20).
- Walls: 2.3 from the pocket to the 2x2 knob opening, 1.8 between neighbouring pockets. Heads of neighbouring tiles are 1.6
  apart, a head is 1.9 from the light ring.
- **[P]** Pins are printed upright on the tip, with a brim, filled and slow. The layers then lie across the shaft, so pull tests
  matter.
- **[T]** Four pins must hold more than the pull that takes the knob out of its cup. Also to test: ramp, notch, vibration, wear.

## 4. Frame

- **[D]** Lies on the boat surface, with one boat hole per device.
- **[D]** A chamfered bezel around the panel. The frame is screwed to the boat through the bezel, and printed caps cover the
  screws. The panel comes off with its tiles in place.
- **[P]** The bezel is part of the frame: 10 wide **[D]**, sloping from the tile face down to 2.0 above the boat surface. Its inner
  edge keeps 0.2 to the tiles and hides their sides. A panel of w x h units is then 30 w + 20 by 30 h + 20.
- **[P]** Bezel screws: 3 countersunk (head 6.0), in bores of 6.4 centred 5.4 from the outer edge, with 1.1 of plastic under
  the head. At least 4, on the straight sides, not in the mitred corners. Split frames need some on every piece.
- **[P]** Caps: press fit (bore 6.4, ribs 6.56), sloped like the bezel, with a small notch at the high side to lift
  them. All caps are the same part.
- **[D]** Universal hole pattern, cut per layout where devices need room. Blank areas keep their pattern for later.
- **[D]** Bed size is a setting. Larger frames are split into joined pieces.
- **[P]** Thickness 5.2, printed back down. Floor and pocket: 2.6 and 2.6 with `lock`, 2.4 and 2.8 with `m3`. A window of about 16 diameter in each free cell saves material.
- **[P]** Splits run only along grid lines and never through a device opening. Joint design is open.
- **[P]** Device opening for a knob 57.9. Two 2x2 knobs side by side leave a rib of 2.1.

Height from the boat surface to the tile face: 3.0 + 5.2 = **8.2**. An M3x8 ends 0.2 above the boat surface.

## 5. Knob element

One cup with integral light ring for all knob sizes. Cup, fits and device sizes come from `hardware/case/case.py` in
`BoatHacks/signalk-rotary-knob` (CC BY-SA 4.0).

| Value | Now | State |
|---|---|---|
| Grip over the crush ribs | 45.8 | fits, two gauges |
| Hole in the tile, ribs on the cup | 57.2, 57.4 | gauge fits, not tested in a thin wall |
| Light ring outside | 58.5 | gauge fits |
| Light ring inside (`RING_ID`) | 46.7 | was 46.5, the ring rubbed in one orientation, new value **[T]** |
| Rear rim to turning ring (`RING_H`) | 19.1 | gauge fits |
| Height clearance under the turning ring (`RING_GAP`) | 0.7 | was 0.5, new value **[T]** |
| Cup depth behind the face | 24.6 | follows from the above, cable not included |
| Light | | fine on the gauge |

- A 2x2 tile has only 1.2 of wall beside the hole. **[T]** Fallback: cup glued in, or cup and tile in one piece.
- **[P]** Keys stay hidden under the light ring (0.4 reach) and move so that none is at 0, 90, 180 or 270 degrees. The cup
  must keep one common key pattern with the case, or a cup variant is made. To agree with the case.
- The cup is 56.9 wide to 9.4 behind the face and narrows to 51.3 at 12.2. **[P]** Boat hole 57.9, as in the frame. Two 2x2
  knobs side by side would leave 2.1 between the boat holes, so one long hole may be better there.
- Two 2x2 knobs side by side leave 12.7 between the turning rings.

## 6. Other elements

All after the MVP, except the blank.

- **Blank [D]**: any w x h units, optional label.
- **Switches and buttons, sockets [D]**: round or rectangular cutout given in a parts list. Real parts and cutouts are open.
- **Labels [D]**: selectable, engraved or flush in a second colour (a separate STL for the inlay).
- **[P]** On a 1x1 tile the tile fixings leave a circle of about 16 for the device in the frame. Larger parts need a larger tile.

## 7. Layout file

**[P]** JSON, so that FreeCAD's Python (0.21, Python 3.8) reads it without extra packages and a web editor can write it.
Column and row count from 0 at the top left.

```json
{
  "format": 1,
  "name": "example",
  "grid": [4, 2],
  "fixing": "lock",
  "bed": [220, 220],
  "elements": [
    {"type": "knob", "at": [0, 0], "size": [2, 2]},
    {"type": "blank", "at": [2, 0], "size": [2, 2],
     "label": {"text": "SPARE", "style": "engraved"}}
  ]
}
```

- `fixing`: `lock` or `m3`.
- Cells without an element get no tile. The frame keeps its holes there.

The script stops with a clear message when:
- the file is not valid, or has an unknown format, type or setting
- elements overlap or leave the grid
- a knob has a size other than the four above
- a frame needs a split that would cut a device opening

## 8. Generator and output

```
<FreeCAD python> generate.py layout.json out/
```

- Files: one STL per different tile, the cup, the frame (or its pieces), pins, caps, inlays where used, and `parts.txt` with
  counts, screws and print orientation.
- A drilling template for the boat (SVG, 1:1) with screw holes and device holes. **[P]**
- Each element is one Python module with: its sizes, the tile cut, the frame cut, the boat hole, the extra parts.
- All sizes and fits in one settings file. Every solid is checked to be valid, and every mesh to be closed.

## 9. MVP

1. **[D]** 2x2 knob tile, blank tile, frame with bezel. The layout file above is the example.
2. **[P]** Test prints first: a 2x2 knob tile alone, and a piece of bezel with screw and cap, one corner with a quarter-turn pin, and one with M3 and nut pocket.
3. **[P]** Done when the example prints without supports, goes together with both kinds of fixing, and a knob holds while it is
   pressed, turned and pulled.

Then: 2x3, 3x2 and 3x3 knobs, splitting, labels, switches, sockets, and later the web editor.

## 10. Open points

1. Bezel screw bores and caps: fit by test print.
2. Press fit in a 1.2 wall, 2.1 rib between two knobs. Both by test print.
3. Does the turning ring still rub with the new light ring values? Not printed yet.
4. Key pattern shared with the case.
5. Joint between frame pieces.
6. Switch and socket parts.
7. Room behind the boat surface: the cup needs about 16.4 there, plus the cable.
8. Quarter-turn pin: strength across the layers, preload, click, vibration and wear. Sag of the pocket ceiling.

## 11. Licence

**[D]** Models: CC BY-SA 4.0. Generator code: Apache 2.0. Third-party models are not copied into the repository, and their
licences are named.
