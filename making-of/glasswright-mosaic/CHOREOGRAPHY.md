# Making Glasswright Mosaic

The sampler is suspended by two forged eyes. A bowed bronze outer hoop, fine lead came, and radial spokes carry four thick pieces of mottled glass. The rough contour, beveled facets, solder beads, and tiny etched tally are individually modeled. The center-bottom witness sits behind six setting claws. All artwork, meshes, shaders and text are original.

Four Blender passes keep identical optics, camera and framing. Changing the pane changes the witness emission and a restrained colored reflection on the slate behind it. For the seat action a localized blend leaves a short trace of the former color; a small shift of the incoming facet suggests it drops into its lower setting. The radio state commits at the beginning and cancels any earlier motion on a fresh selection. Reduced motion skips those two overlay animations and shows the correct pass immediately.

The displayed token is a design value, not a promise to match the average pixel color of the glass. Nothing is fetched beyond loading the script. No audio.

## Rebuild

```sh
cd making-of/glasswright-mosaic
blender -b -t 4 -P model.py -- assets
for n in amber fern cobalt plum; do magick "assets/$n.png" -quality 83 "assets/$n.webp"; done
node bundle.mjs
CHROMIUM=/path/to/chromium node test.mjs
```

Install `playwright-core` for the test. It uses a 640 px form fixture and standalone touch widths of 320 and 390 px to click and tap the pane coordinates directly. It verifies native keyboard interaction, single events, disabled and silent property behavior, reduced motion and channel differences in a sampled region of the actual lower witness shard.
