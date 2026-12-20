# Making Courier’s Inlay

A tarnished walnut carrier holds a slip on the left and a copper transfer mirror on the right. The right-hand strike pad sits low so the two pieces can read independently as keys you would find on a dispatch desk. Corner peens, pad grip lines, slip clips and the reverse bearing mark are modeled, not textures or downloaded scenery. The selectable route type is positioned over the ruled parchment in HTML.

1. **Press:** the copper pad moves down a hair while pressed; the status reports that the write is pending.
2. **Spring (0–225 ms after confirmed write):** the mirror takes up the spring gap, tips back, then lifts edge-on. The bare bed pass holds the whole case and slip motionless.
3. **Transfer (225–485 ms):** the patinated reverse comes around, overshoots a little, then rests. If the browser denies the write, no turn happens and the manual selection affordance is shown.
4. **Reduced motion:** same outcome and feedback without the flip.

All geometry and procedural materials are original. The upright camera keeps the plate masks registered across renders. The browser bundle contains the WebP frames; there is no live WebGL model, remote font, network service, or audio.

## Rebuild the bundle and run the browser test

```sh
cd making-of/courier-inlay
blender -b -t 4 -P model.py -- assets
for n in front reverse bed; do magick "assets/$n.png" -quality 83 "assets/$n.webp"; done
node bundle.mjs
CHROMIUM=/path/to/chromium node test.mjs
```

The test uses `playwright-core`, localhost, a 640 px gallery-like form, and touch viewports at 320 and 390 px. It uses Chromium’s actual clipboard and reads the code back solely as a test assertion. A separate denied context verifies full manual selection, including text containing markup-like characters. The test also changes the displayed code during an actual clipboard write and checks the original value in both the clipboard and event. Intermediate PNGs are not checked in.
