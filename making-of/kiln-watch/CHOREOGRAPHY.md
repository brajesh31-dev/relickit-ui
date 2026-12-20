# Making Kiln Watch

The freestanding kiln starts at the floor, not a UI card. Cast-iron feet carry stacked firebrick; separate wedge stones meet at the arch, and the chimney has a short iron collar. The hollow ceramic vessel is a mesh made by turning a drawn profile with slight variation, adding a rolled lip, and cutting a quiet slip band into the shoulder. Bronze peens, closed air slots, and a tick-marked ash sill are separate geometry. All materials and artwork are original.

The four registered camera passes start unlit, then move a small warm light upward inside the chamber. The vent nearest that height shines strongest. Mixing adjacent passes lets progress travel in either direction without jumping between four markings. The front sill remains fixed and is aligned with the native range hit region. When reduced motion is on, the blend still represents the current value but does not animate from its previous value.

The underlying progress is always external or explicitly scrubbed in demo mode. No timers, sound, connections, real-world process controls, or finished-firing claims. Nothing is fetched beyond the entry script.

## Rebuild

```sh
cd making-of/kiln-watch
blender -b -t 4 -P model.py -- assets
for n in 0 1 2 3; do magick "assets/heat-$n.png" -quality 83 "assets/heat-$n.webp"; done
node bundle.mjs
CHROMIUM=/path/to/chromium node test.mjs
```

The test uses `playwright-core` and the Chromium binary supplied above. It serves a 640 px gallery form and the standalone page at 320 and 390 px, clicks computed stage coordinates on the rail, and checks programmatic values, accessibility, keyboard, event pairs, heat interpolation, and reduced motion. Render PNGs are intermediates and are not checked in.
