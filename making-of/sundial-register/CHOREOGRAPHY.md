# Sundial Register: a sandstone deictic instrument

A compact ten-sided dial sits between carved sandstone shoulders. The Blender model cuts a shallow circular bed, inlays a lower compass rose, and lays out five brass pins among 37 hour divisions. The maker’s marks and the brass shoe are separate geometry. The three transparent renders are the fixed dial, the solid gnomon, and a separately cut stone tab. All three are original authored geometry, materials and lighting. No sampled sound or third-party images are used.

## Calibration and choreography

1. A finger or key selects a physical stone. The checked tab shows a brass outline; native radio state changes independently of the picture. The browser commits the new daypart and announces it once.
2. The shadow stays attached to the fixed gnomon. At each frame its apex lands on a continuous ellipse passing through the five modeled brass pins. The longest shadows sweep near the ends of the row; the noon shadow points through the middle. The browser projects the convex hull of the fixed brass footprint and the projected blade tip rather than rotating a fixed-length CSS drop shadow.
3. Daylight on the stone shifts from cool dawn to warm morning, neutral bright noon, warm afternoon, and violet dusk. A radial wash follows the implied light source and is masked by the dial's alpha. It cannot tint the surrounding page. The separate blade layer remains above the calibrated shadow. Optional contact is synthesized by a low stone hit and short metallic transient.
4. Reduced motion keeps the chosen pose, same lighting and form value but removes travel and the tab compression.

### Coordinates

Dial and blade share a camera covering 7.4 × 4.233 units at 888 × 508 pixels. The SVG uses the same 120 px/unit conversion. The dial pins sit at `(1.19 × 1.78 × cos(a), 1.19 × sin(a))` where `a = 154° − 32° × daypartIndex`. This is the mechanism's stylized daypart calibration, not a geographic/time conversion or astronomy utility.

### Rebuild and verify

`bash making-of/sundial-register/render.sh` regenerates Blender/Cycles CPU renders, encodes them with ImageMagick WebP and embeds them. Run `node making-of/sundial-register/bundle.mjs --check` to verify the checked-in bundle matches its generation inputs.

`node making-of/sundial-register/test.mjs` verifies the real visible radio surfaces in a 640px gallery form and at 320/390px mobile widths. It also checks native keyboard interaction, shadow calibration, lighting, reduced motion, and value/form events. Set `CHROMIUM` and `RELIC_PLAYWRIGHT` if installed outside standard paths.
