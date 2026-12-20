# Portage Pins: survey cards and brass fasteners

The material hierarchy is oiled cherry, blackened bronze, saddle-stitched leather, then three cut millboard cards with raised contour and route lines. The octagonal-looking pin heads sit over a machined round collar; the recessed channels have brass registration corners that mark the placement positions. Blender's orthographic camera intentionally preserves this geometry when the browser scales the artwork.

- **Anticipation:** press gives the visible card a little in-plane compression. After 6 CSS pixels of pointer movement the card lifts, tilts, and casts a longer shadow. Tap and keyboard take the same lifted pose without inventing simulated pointer movement.
- **Travel:** pointer capture sticks the card to the actual finger or mouse. The next candidate slot shows a thin illuminated registration outline; the committed order and form value stay untouched.
- **Contact:** release over a slot inserts the carried card and moves its neighbors. A brief squash/rebound makes the drop read as contact. Release off the central board, Escape, or cancelled pointer capture restores the original order.
- **Motion and sound:** reduced motion keeps the pointer tracking, contrast and status updates but drops the tilt, squash and tween. Opt-in Web Audio synthesizes small pin ticks using short inharmonic oscillations shaped by a gain envelope; nothing is sampled or loaded.
- **Artwork:** all geometry, textures, layout and sound settings are procedural originals. No borrowed imagery, sample libraries or texture maps. The camera and light rig render the board and three movable foreground objects separately so the visual fastener actually moves with its card.

## Rebuild

From the repo root, use `bash making-of/portage-pins/render.sh` (Blender + Cycles CPU, ImageMagick with WebP, Node). The model script remakes the full scene instead of shipping a binary Blender file. Board: 900 × 436. Tiles: 464 × 540 each. Inspect or replace generated WebPs before running `node making-of/portage-pins/bundle.mjs`. `--check` checks that checked-in runtime data is byte-identical to the bundle.


## Interaction verification

Run `node making-of/portage-pins/test.mjs` with `playwright-core` and Chromium available. Set `CHROMIUM` to an executable path and `RELIC_PLAYWRIGHT` to the package path when they are not resolved by default. The test uses actual pointer coordinates over the rendered brass pins inside an independent gallery-style grid/form, including Chromium touch emulation at 320 and 390 CSS pixels.
