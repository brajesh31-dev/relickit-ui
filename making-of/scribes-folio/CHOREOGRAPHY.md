# Scribe’s Folio: model and motion

The shut state is intentionally lopsided: all its weight lies right of the binding. The left is empty tabletop until a chapter arrives. The square edges, exposed tie loops, unequal tab shoulders, concentric map lines, and rag paper corner are geometry, not a photograph or screen texture. The title, tint and tally make the three tabs distinct without relying on color. All Blender meshes, shaders and text are original. There are no third-party textures, type files, samples or props.

- **0–90 ms:** short tip anticipation. The spine doesn't move with the thumb.
- **90–425 ms:** the leaf swings outward from the sewn hinge and briefly overshoots.
- **425–540 ms:** the paper rests. Real text and the fold-back control finish appearing.
- **Reverse:** small lift before the leaf tucks away. Chapter switching immediately cancels the earlier visual motion; the state and focus don't wait on an animation timer.

The four renders are authored at 900 × 558. The component embeds their WebP copies; the open leaf is a correctly registered moving silhouette composited from these passes, not a live WebGL model. Note text remains HTML. The narrow layout stretches the stage vertically to preserve touch-target height.

## Rebuild

From the repository root, with Blender, ImageMagick, and Node installed:

```sh
cd making-of/scribes-folio
blender -b -t 4 -P model.py -- assets
for n in closed contour tide margin; do magick "assets/$n.png" -quality 83 "assets/$n.webp"; done
node bundle.mjs
```

PNG files are intermediate render output. The component makes no network requests after its script has loaded.

## Browser verification

Install `playwright-core` in the repository and provide a Chromium executable. From the root:

```sh
CHROMIUM=/path/to/chromium node making-of/scribes-folio/test.mjs
```

The test serves an isolated 640 px form fixture and the standalone demo. It taps stage coordinates at the rendered tab centers, not arbitrary label locations, and checks mobile touch, keyboard, events, focus, and reduced motion.
