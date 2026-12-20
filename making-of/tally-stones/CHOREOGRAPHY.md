# Tally Stones: grooves and a traveling pawl

Five original irregular Blender meshes have individual baked mineral surfaces, with procedural light quartz veining and distinct outlines. The fumed oak tray carries five dished brass pockets, an inlaid register and a reserve trough. Two independently rendered bronze pushbuttons stand proud of their receiving cups. The void and the real numbered grooves remain visible until each stone covers its own socket.

## Counter motion

1. The visible bronze button compresses slightly when pressed. A valid step immediately updates the count and announces the committed value.
2. The target stone rises out of the reserve trough, rolls a few degrees and lifts its shadow. It crosses up to a tally pocket, or back down to its original reserve slot for a removal.
3. The pawl retracts just above the rule, moves laterally to the occupied index, and seats. The stone contacts the wood, compresses by a few percent and rebounds one pixel. If enabled, a short damped oscillator/noise waveform marks local stone-on-wood contact. Quick reversal interrupts the corresponding stone's pending sound.
4. Reduced motion preserves the positions of the stones, the active index, and the count, but removes the transfer and bounce.

The orthographic stage covers 8.9 × 3.7 model units around the tray. Position rules use the same two modeled rows and five vertical lane centres. Only the pebbles and the bronze pawl move; the bed, ring markings, and receiving cups do not.

## Build and verify

`bash making-of/tally-stones/render.sh` remakes the Blender scenes with Cycles CPU, encodes the artwork using ImageMagick WebP, and embeds all art in the browser runtime. No external model, image or sound assets are used. `node making-of/tally-stones/bundle.mjs --check` checks the already generated bundle.

`node making-of/tally-stones/test.mjs` tests real thumbnail coordinates on a 640px gallery form and at 320 and 390 CSS pixels with Chromium touch input. Set `CHROMIUM` and `RELIC_PLAYWRIGHT` when the executable and package aren't on standard paths.
