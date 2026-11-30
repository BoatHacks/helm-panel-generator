# Web app design

Status: first version, 2026-11-27, for spec draft 0.17. Marks as in the spec: **[D]** decided, **[P]** proposed.

## 1. Purpose and scope

- **[P]** A layout editor on GitHub Pages that writes the layout file of spec section 8. The generator (FreeCAD Python)
  stays the only place that makes STL files, so a layout made in the browser and one written by hand give the same parts.
- **[P]** Version 1: editor, checks, 2D and 3D view, parts list, drilling template, open and save. No account, no server,
  nothing sent anywhere.
- **[P]** Later: STL files in the browser (section 6), switches and sockets once spec section 6 has real parts.
- Online at https://boathacks.github.io/helm-panel-generator/, published by the Pages workflow on every push to `web/`.

## 2. Screens

Desktop, three columns:

| Left | Middle | Right |
|---|---|---|
| Panel settings, box settings with side view | Add (palette), editor with 2D / 3D, selected tile | Checks, sizes, parts, files |

- Between 900 and 1280 px the right column moves below the other two.
- **[P]** Below 900 px (phone): tabs Layout, Settings, Checks, Files. The editor comes first on the Layout tab, the palette
  below it. The Checks tab shows the number of errors.
- Header: title, layout state (valid, notes, errors, with the state colour), grid and outline size, spec draft, day and night.

## 3. Editing

- **[P]** Choose an element in the palette, then click or tap a cell: the element goes there with its top left corner,
  pushed back inside the grid at the right and bottom edge. A ghost shows green where it fits and red where not.
  The palette button stays pressed, so several can be placed. Esc or a second tap on the button stops.
- Click a tile to select it, drag to move it (snaps to the grid, only to free places). Arrow keys move, Delete removes.
- Selected tile: place, size (with the 0.4 gap), panel default or peg, label and style, Turn (2x3 to 3x2 and blanks),
  Copy (to the first free place), Remove.
- Undo and redo for every change (Ctrl+Z, Ctrl+Y), up to 200 steps.
- Changing columns or rows never removes tiles. Tiles that leave the grid are shown red with an error.
- With a box the frame is part of the box shell (spec draft 0.14, section 7): no frame screws, the mount setting is
  greyed out, and the panel must fit the bed in one piece.
- Display (spec draft 0.17): the palette has Display 7.9 (8x3). Turn makes it 3x8. The editor draws the glass dashed and
  the window filled.
- Switches and sockets (spec draft 0.16): the palette has Toggle (1x1), Button (16 mm, 2x1), USB and 12V (2x2). The
  selected tile has a Device list (toggle, button 12, 16, 19, 22, USB, 12V). A larger device grows its tile from the same
  corner when there is room, else Checks says which size it needs.
- Rail clamp (spec draft 0.15): None, Back or Bottom (Back wall or Base on a table box), pipe 22, 25 or 38, pipe angle.
  A wall box on a clamp hides the bulkhead fixing. The side view and the 3D view show the clamp and the pipe instead of
  the table or bulkhead.

## 4. Checks

The checks follow the stop messages of spec section 8, so a file the app calls valid is one the generator accepts:

- the file shape: format 1, known settings and types, whole numbers, sizes
- overlap and leaving the grid
- knob sizes 2x2, 2x3, 3x2, 3x3
- switch and socket kinds, button sizes, and a tile large enough for the device
- display kind and its 8x3 or 3x8 tile
- every tile fits the bed
- peg only on `lock` panels
- frame split: the frame must fit the bed in pieces cut along grid lines that miss every knob
- frame screws: at least 4 places per frame piece, otherwise the message says to use `rear`, free a cell or use a blank
- box: wall or table, angle 0 to 60, fixing for wall boxes, cable exits that fit their wall
- rail clamp: pipe size, face, angle, and that the saddle fits its face clear of cable exits (the message names the angles
  that fit)

Notes, which do not stop the generator: two devices closer than 3 mm between their boat holes (open point 2), split
frames (joint still open, open point 5), a rail pipe that is not 22, 25 or 38, long labels, labels on knob tiles, an empty panel, table angle above 45.

Clicking a check that belongs to a tile selects that tile.

## 5. Rules the app works out

These are new and proposed. The generator should use the same rules, so they live in `js/model.js` to port to Python.

- **[P]** Frame screw places, as spec section 4: `front` in the middle of free cells, under each cell of a blank,
  in the strips of 2x3 and 3x2 knobs (39 from the centre) and of 3x3 knobs (38 from the centre, all four sides).
  `rear` adds places under the bezel: on the middle of a knob's outer edge, else the middle of each border cell. When
  a nut would come closer than 1.2 to a device opening it moves 3.0 out. This gives exactly the tested places of the
  2x2 frame (33 from the centre) and the 3x3 frame (45 from the centre).
- **[P]** How many screws: per frame piece, the place nearest each corner, then more spread out (each new one as far
  from the others as possible) up to 1 screw per 200 mm of piece outline, at least 4.
- **[P]** Frame splits: fewest pieces first, then the most even pieces, so no thin strip is left over. All pieces lie
  the same way on the bed.
- **[P]** Table box height: the face centre is high enough for 15 of cable room behind every cup along its axis, and for
  2 between the lowest cup edge and the base, plus `extra_depth`. Without knobs the front wall stays at least 8 high.
  For the 2x2 knob at 25 degrees this gives the tested box (68.9 x 76, face centre 28.5 above the base).
- **[P]** Wall box depth: cup 16.4 plus 15 cable room (15 without knobs), plus front wall, back plate and `extra_depth`.
- **[P]** Device openings in the frame (`tileOpening`, `openings` in `js/model.js`): every knob, switch and socket gets
  one round opening, a display a rectangle with ears (`openingOutline`). `rear` nut pockets keep 1.2 from all of them
  (`openingDist`), and box depth counts each device's room behind.
- **[P]** Rail clamp place: in the middle across the face, in the middle of the free part along it, 2 from the edges and
  past a cable exit in that face (`railPlace` in `js/model.js`).

## 6. STL files in the browser (later)

Possible with manifold-3d (Apache 2.0, WebAssembly, the CSG kernel used by OpenSCAD). The shapes are boxes,
cylinders, cones and extrusions, which manifold handles well. The cost: every element module exists twice (Python and
JavaScript) and must give the same parts. Proposal: keep the generator as the reference, and port only once the
MVP prints are settled, with a test that compares volumes of both.

## 7. Look

Follows the BoatHacks `signalk-visuals` guideline, without its tech stack and live data parts:

- dark in day and night, the same palette and `-rgb` triplets, flat panels with corner brackets, state colours
  for checks (green valid, orange notes, red errors)
- uppercase tracked labels, monospace numbers, 48 px targets on the phone, visible focus rings
- **[P]** Day and night: there is no Signal K server behind GitHub Pages, so the header has a Day / Night switch,
  kept in the browser. `?mode=night` in the address also works.
- **[P]** The 3D view takes its colours from the same variables, so night dims it too. The light ring glows in the
  green of the palette.
- The drilling template is black on white, because it is printed on paper.

## 8. Tech

- No build step. ES modules, served as they are. three.js 0.187.0 vendored under `vendor/three/` and loaded only when
  the 3D view is opened. An import map points `three` to it.
- No data leaves the page. Local storage keeps the last layout and the day or night choice.
- Unit tests for the layout rules with `node --test`. The Pages workflow runs them before it publishes.

## 9. Open questions

1. **Cable exit names on a table box.** The spec example `bottom-back` was meant as "the back wall, at the table" (the
   tested 2x2 box). Read literally it is the bottom wall at its back edge. For now the app reads `bottom` on a table box
   as the back wall, `left` and `right` as the sides, and refuses `top`. Better names, for example `back`, `left`,
   `right`, `front`, each with `-base` for an exit open through the base?
2. **Front edge height in spec section 7.** It says front edge 12.4 and back edge 47.5 "above the table". 12.4 is above
   the base plate, 47.5 includes it. Above the table the front edge is 15.4.
3. **Label style names.** The app uses `engraved` and `inlay` (flush in a second colour). OK?
4. **Labels on knob tiles.** Allowed with a note, drawn at the bottom edge. A 2x2 knob tile has no room for one.
5. Should the editor get its own spec section 13, or is this file enough?
