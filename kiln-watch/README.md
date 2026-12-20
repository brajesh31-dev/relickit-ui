# Kiln Watch

A read-only progress meter set into a hand-built pottery kiln. As the host value rises, reflections climb the firebrick chamber and the vents warm from the bottom up. The value describes the progress your application supplies. It does not measure a kiln, track temperature, run a timer, or determine a firing outcome.

```html
<script defer src="./kiln-watch.js"></script>
<fellowship-kiln-watch value="24"></fellowship-kiln-watch>
```

- Set the `value` attribute or assign `.value` to update the meter. Values are rounded to whole percent and clamped to 0–100; missing and non-finite values produce 0. Programmatic updates are silent.
- A native progress element labeled **Kiln progress** exposes the current value, and the artwork prints a visible percentage.
- Add the boolean `demo` attribute (or set `.demo = true`) to expose the **Demo scrub** range control on the kiln sill. Use a pointer or touch on the rail, or Tab to it and use the arrow, Home, and End keys.
- The demo emits bubbling, composed `input` and `change` events on the custom element at native slider timing. Read `detail.value` for the new whole-percent value. Normal read-only usage has no interactive controls.
- Reduced motion removes the heat crossfade while preserving every visible state.

[Standalone demo](./index.html) · [Model and test notes](../making-of/kiln-watch/CHOREOGRAPHY.md)
