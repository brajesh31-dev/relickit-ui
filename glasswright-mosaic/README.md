# Glasswright Mosaic

Four individually cut panes hang in a soldered lead frame. Select a pane and the small witness shard at the bottom catches its color. The selected design token is printed under the frame.

```html
<script defer src="./glasswright-mosaic.js"></script>
<fellowship-glasswright-mosaic value="fern"></fellowship-glasswright-mosaic>
```

| `value` | `.token` |
| --- | --- |
| `amber` (default) | `#C88A3C` |
| `fern` | `#5E995F` |
| `cobalt` | `#4979BF` |
| `plum` | `#A45D8E` |

- Read or assign `.value`, or set the attribute directly. Invalid or missing values resolve to amber; programmatic updates do not fire events.
- Listen for one bubbling, composed `change` on the custom element after a user selects a different pane. The event carries `detail.value`, `detail.previous` and `detail.token`.
- Tab enters the native radio group. Arrow keys move and select; Space selects the focused radio. Use `disabled` (or `.disabled`) to turn off interaction. The selected pane and token remain visible.
- Reduced motion uses the exact same color state, without the shard movement.

[Standalone demo](./index.html) · [Blender model, choreography and test](../making-of/glasswright-mosaic/CHOREOGRAPHY.md)
