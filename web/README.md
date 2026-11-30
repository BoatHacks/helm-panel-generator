# helm-panel-generator web app

A layout editor for helm panels that runs in the browser, on GitHub Pages or from any static web server. It writes
the layout file of spec section 8 for the generator, which then makes the STL files with FreeCAD's Python.

Nothing leaves the page. The layout is kept in the browser (local storage), and a share link holds the whole layout
in the address after `#`.

## What it does

- Place knobs (2x2, 2x3, 3x2, 3x3), toggle switches, push buttons (12 to 22 mm), USB and 12V sockets, a 7.9 inch display, and blank tiles
  of any size on the 30 mm grid. Drag to move, arrow keys and
  Delete for the selected tile, undo and redo.
- Panel settings: name, columns and rows, tile fixing (lock pin or M3), frame mount (front or rear), printer bed.
- Per tile: peg instead of pins, label (engraved or inlay).
- Box: none, wall (VHB, screws or strap) or table (angle 0 to 60), extra depth and cable exits, with a side view.
  Optional rail clamp for a 22, 25 or 38 pipe on the back or the bottom of the box, at any pipe angle.
- Checks as the generator makes them: overlap, grid, knob sizes, device kinds and tile sizes, peg on `m3`, too few places for frame screws,
  a split through a device opening, box angle and cable exits. Notes for two knobs side by side and split frames.
- The frame drawn as it would be made: bezel, pins, frame screws (`front` under tiles or `rear` nut pockets),
  windows in free cells and split lines.
- 3D view of the panel, on a bulkhead or on its box.
- Files: `layout.json`, `parts.txt` and a drilling template (SVG at 1:1, black on white, with a 100 mm bar to check
  the print scale). Open a layout file to edit it.

STL files are not made in the browser yet. See `DESIGN.md`.

## Run it

Any static server works. For a quick local look:

```
node serve.mjs
```

then open http://localhost:8137/. `?mode=night` starts in night colours.

Tests of the layout rules (no browser needed):

```
node --test test/*.test.mjs
```

## Files

| Path | What |
|---|---|
| `index.html`, `css/app.css` | page and styles (signalk-visuals console look) |
| `js/model.js` | sizes from the spec, checks, frame screws, frame splits, box sizes, parts list, file format |
| `js/editor.js` | the 2D editor (SVG in mm) |
| `js/preview3d.js` | the 3D view, loaded only when it is opened |
| `js/boxview.js` | box side view |
| `js/template.js` | drilling template |
| `js/util.js` | share links, file names, number input |
| `vendor/three/` | three.js 0.187.0, MIT, unchanged copies from npm with its licence |
| `test/` | unit tests with `node --test` |
| `serve.mjs` | local static server for testing, not published |

## Browser support

Current Chrome, Firefox, Safari and Edge on laptops, tablets and phones. It uses ES modules, an import map and
WebGL for 3D. Older multifunction displays (Chromium 69) are not a target: the editor is used at a desk, not on the
helm.

## Licence

Code Apache 2.0. three.js MIT (`vendor/three/LICENSE`).
