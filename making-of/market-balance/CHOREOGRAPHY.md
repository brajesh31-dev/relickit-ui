# Market Balance: a linked, counterweighted prop

The scale's stable body is a walnut platform with two cast feet, a verdigris enamel pillar, brass hooped stem and a calibration rail. Separate Cycles renders show a forged beam, two plumb pan assemblies, and the round brass-and-enamel knob. The left pan carries a square merchant’s weight, the right a turned counterweight so their silhouettes are not mirror duplicates. The pieces are original procedural Blender geometry and textures.

## Linkage and interaction

| Beat | What moves |
| --- | --- |
| Grab | The viewer sees the same knurled round knob that the pointer can grab. The slider is native with a 44 CSS-pixel-high surface and custom pointer capture so previews are cancellable. |
| Carry | The thumb moves under the mouse or finger. The four rendered layers stay in registration: a fixed fulcrum and body, one angular beam, and two independently plumb pans attached to the beam's end eyes. |
| Settle | Committing a left/right share changes the form value once. The velocity of the beam feeds a damped angular spring; the pan centres are evaluated from that same angle on each frame, not animated independently. |
| Cancel | Escape or cancelled capture restores the previous allocation and returns the loaded side to the committed pose. Lower motion snaps there directly. |

The layout coordinates come from a common orthographic stage that is 8.2 × 4.2 model units. The axle is at world (0, .93), with beam endpoints ±2.54 units from its centre. CSS positions are percentages of this stage; the browser rotates the beam around its midpoint and evaluates both endpoint positions from its current sine and cosine. Each pan image has its chain hook ~6.8% from the top; that point follows the end of the beam while the rest of the assembly remains plumb. The same data drives animation for pointer, keyboard, and reduced-motion settings.

The optional oscillator transient combines a low wood tap and two short metallic notes. No audio files, borrowed assets, texture packs or scene libraries are required.

## Rebuild and verify

From the repo root: `bash making-of/market-balance/render.sh` (Blender/Cycles CPU, ImageMagick with WebP, and Node). Or retain the checked-in assets and run `node making-of/market-balance/bundle.mjs`; add `--check` to verify that the self-contained runtime is current.

Run `node making-of/market-balance/test.mjs` with Chromium and `playwright-core`. Set `CHROMIUM` and `RELIC_PLAYWRIGHT` if they are installed outside the regular path. Test scenes include a 640px control inside a desktop gallery grid and actual CDP touch input on a 320/390px mobile gallery form.
