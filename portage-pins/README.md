# Portage Pins

Three brass-headed survey cards on a stitched leather portage board. Reorder them to store the itinerary, without needing to trace or classify the map.

| Input | Reorder |
| --- | --- |
| Mouse or touch | Drag directly from the brass pin (the rest of the card is also a target). Drop on a new stop to insert there. |
| Tap / click | Select a source card, then the destination card. Select the source again to put it back. |
| Keyboard or switch | Tab to a pin. Space or Enter lifts it; Left/Right or Home/End picks a destination. Space or Enter places it. Escape cancels; leaving the control while lifted by keyboard also cancels. |
| Form | `name="route"` submits the comma-separated IDs. A form reset restores the initial `value` attribute. |

```html
<script src="./portage-pins.js"></script>
<fellowship-portage-pins name="route" value="alder,ford,ridge"></fellowship-portage-pins>
```

`value` reads or sets a comma-separated permutation of `alder`, `ford`, `ridge`. Setting it establishes a new reset default; invalid permutations restore the default itinerary. A completed reorder emits one bubbling, composed `change` with `detail: { value, previous, order }`. Previews, no-op drops, cancelled drops, programmatic changes and form resets emit none. The native button surfaces support touch and keyboard and stay positioned over the visible art. Explicit `disabled` and disabled form fieldsets are supported. Sound is off by default; add `sound` to enable the synthesized lift/brass-stop result. The control respects reduced motion and needs neither network assets nor canvas/WebGL at runtime.

[Open the standalone demo](./index.html) · [Making of](../making-of/portage-pins/CHOREOGRAPHY.md)
