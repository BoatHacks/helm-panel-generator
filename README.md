# helm-panel-generator

Generates 3D-printable helm panels from a layout file: a frame with a bezel and tiles on a 30 mm grid, for the
signalk-rotary-knob and blank tiles, on a boat surface or in a printed box.

- [SPEC.md](SPEC.md): the design, what is decided and what is still open
- [web/](web/): the layout editor, online at https://boathacks.github.io/helm-panel-generator/
- [testpieces/](testpieces/): FreeCAD scripts and STL files of the test prints

## Licence

- Code (the generator and the web app): Apache 2.0, see [LICENSE](LICENSE).
- Models (STL files, drawings, and the test piece scripts in `testpieces/`): CC BY-SA 4.0, see
  [LICENSE-models](LICENSE-models).
- three.js in `web/vendor/three/`: MIT, see its [LICENSE](web/vendor/three/LICENSE).
