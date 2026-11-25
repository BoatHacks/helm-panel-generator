# helm-panel-generator: specification

Status: draft 0.4, 2026-11-25. Nothing is built yet. Sizes are in mm.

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
- **[P]** Face 3.0 thick, small chamfer (0.6) on the front edge.
- **[P]** Tiles are flat at the back and lie on the frame.

## 3. Screws

- **[D]** M3 from the front at the tile corners. Screws from behind were dropped, because they make the panel too tall.
- **[P]** Position: 5 in from both cell edges at the four corners of the tile, so (+-25, +-25) on a 2x2. The holes of each
  cell are at (+-10, +-10) from the cell centre. A countersunk head of 6.0 clears the 58.5 light ring by about 3.1.
- **[D]** Threads in the frame, selectable for the whole frame:

| Option | Screw **[P]** | Frame hole **[P]** |
|---|---|---|
| Hex nut | countersunk M3x8 | 3.4 hole, hex pocket 5.7 x 2.8 at the back |
| Heat-set insert | countersunk M3x6 or x8, depending on the insert | insert hole, set from the back |
- **[D]** Screw heads: plain countersunk steel screws, or printed knurled ones with a closed top. Both use the same
  countersunk tile hole, so they can be mixed and swapped.
- **[P]** Knurled screw: a printed knurled body, 8 diameter and about 4 high, with a conical nose (6.0 to 3.4, 1.7 deep) that
  sits in the countersink. A steel M3x8 hex bolt goes in from the top into a hex pocket (5.5 across flats, floor level with
  the tile face), then a printed lid is pressed or glued in. Walls are 0.8 at the corners of the hex.
- The nut or insert, and the bolt tip 0.2 above the boat surface, stay as in the table. For inserts the bolt length depends on
  the insert.
- Finger tight only. Vibration may loosen them, to be tested. **[T]**
- Clearances of an 8 head: 2 to the head on the next tile, 2.1 to the light ring and 7.7 to the turning ring of a 2x2 knob.

## 4. Frame

- **[D]** Lies on the boat surface, with one boat hole per device.
- **[D]** Screwed to the boat with screws that are hidden under the tiles. To take the panel off, take those tiles off.
- **[D]** A chamfered bezel around the panel, no visible screws in it.
- **[P]** The bezel is part of the frame: 8 wide, sloping from the tile face down to 1.0 above the boat surface. Its inner edge
  keeps 0.2 to the tiles and hides their sides. A panel of w x h units is then 30 w + 16 by 30 h + 16.
- **[D]** Universal hole pattern, cut per layout where devices need room. Blank areas keep their pattern for later.
- **[D]** Bed size is a setting. Larger frames are split into joined pieces.
- **[P]** Thickness 5.2: 2.4 floor and 2.8 pocket. A window of about 17 diameter in each free cell saves material.
- **[P]** Frame screws: 3 countersunk (head 6.0), at least 4, near the corners of the panel, clear of tile screws and openings.
  Under a 2x2 knob tile the only place is beside the tile screws at an outer edge, about (26.8, 18.5), with 0.6 from the
  screw head to the opening. Other tiles have more room.
- **[P]** Splits run only along grid lines and never through a device opening. Joint design is open.
- **[P]** Device opening for a knob 57.9. Two 2x2 knobs side by side leave a rib of 2.1.

Height from the boat surface to the tile face: 3.0 + 5.2 = **8.2**. An M3x8 ends 0.2 above the boat surface.

## 5. Knob element

One cup with integral light ring for all knob sizes. Cup, fits and device sizes come from `hardware/case/case.py` in
`BoatHacks/signalk-rotary-knob` (CC BY-SA 4.0).

| Value | Now | State |
|---|---|---|
| Grip over the crush ribs | 45.8 | gauge fits |
| Hole in the tile, ribs on the cup | 57.2, 57.4 | gauge fits, not tested in a thin wall |
| Light ring outside, inside | 58.5, 46.5 | **[T]** |
| Rear rim to turning ring (`RING_H`) | 19.1 | **[T]**, by cards and photo: 18.7 to 19.4 |
| Height clearance under the turning ring | 0.5 | **[T]**, 0.1 to 0.8 expected |
| Cup depth behind the face | 24.8 | follows from the above, cable not included |

- A 2x2 tile has only 1.2 of wall beside the hole. **[T]** Fallback: cup glued in, or cup and tile in one piece.
- **[P]** Keys stay hidden under the light ring (0.4 reach) and move so that none is at 0, 90, 180 or 270 degrees. The cup
  must keep one common key pattern with the case, or a cup variant is made. To agree with the case.
- The cup is 56.9 wide to 9.6 behind the face and narrows to 51.3 at 12.4. **[P]** Boat hole 57.9, as in the frame. Two 2x2
  knobs side by side would leave 2.1 between the boat holes, so one long hole may be better there.
- Two 2x2 knobs side by side leave 12.7 between the turning rings.

## 6. Other elements

All after the MVP, except the blank.

- **Blank [D]**: any w x h units, optional label.
- **Switches and buttons, sockets [D]**: round or rectangular cutout given in a parts list. Real parts and cutouts are open.
- **Labels [D]**: selectable, engraved or flush in a second colour (a separate STL for the inlay).
- **[P]** On a 1x1 tile the screws and nut pockets leave a circle of about 17 for the device in the frame. Larger parts need a larger tile.

## 7. Layout file

**[P]** JSON, so that FreeCAD's Python (0.21, Python 3.8) reads it without extra packages and a web editor can write it.
Column and row count from 0 at the top left.

```json
{
  "format": 1,
  "name": "example",
  "grid": [4, 2],
  "thread": "nut",
  "screws": "knurled",
  "bed": [220, 220],
  "elements": [
    {"type": "knob", "at": [0, 0], "size": [2, 2]},
    {"type": "blank", "at": [2, 0], "size": [2, 2],
     "label": {"text": "SPARE", "style": "engraved"}}
  ]
}
```

- `thread`: `nut` or `insert`. `screws`: `countersunk` or `knurled`, only decides which parts are made.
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

- Files: one STL per different tile, the cup, the frame (or its pieces), inlays where used, and `parts.txt` with counts, screws
  and print orientation.
- A drilling template for the boat (SVG, 1:1) with screw holes and device holes. **[P]**
- Each element is one Python module with: its sizes, the tile cut, the frame cut, the boat hole, the extra parts.
- All sizes and fits in one settings file. Every solid is checked to be valid, and every mesh to be closed.

## 9. MVP

1. **[D]** 2x2 knob tile, blank tile, frame with bezel. The layout file above is the example.
2. **[P]** Test prints first: a 2x2 knob tile alone, and one corner with both screw types, nut pocket and insert.
3. **[P]** Done when the example prints without supports, goes together with nuts and with inserts, and a knob holds while it is
   pressed, turned and pulled.

Then: 2x3, 3x2 and 3x3 knobs, splitting, labels, switches, sockets, and later the web editor.

## 10. Open points

1. Frame screws under a 2x2 knob tile are tight. Check by test print.
2. Press fit in a 1.2 wall, 2.1 rib between two knobs. Both by test print.
3. New gauge results: light ring height, gap, rubbing, light.
4. Key pattern shared with the case.
5. Joint between frame pieces.
6. Switch and socket parts.
7. Room behind the boat surface: the cup needs about 16.6 there, plus the cable.
8. Knurled screws: hold of the lid and nose, loosening by vibration.

## 11. Licence

**[D]** Models: CC BY-SA 4.0. Generator code: Apache 2.0. Third-party models are not copied into the repository, and their
licences are named.
