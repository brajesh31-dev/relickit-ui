# Wayfinder

A three-position route selector built as a bronze surveyor’s instrument. A worn walnut case protects a parchment survey, three enamel seals, and a separately lit, pivoting needle. The three destinations are **Reed Bridge**, **The Cairn**, and **Lantern Ford**.

Tap a seal or drag the bronze needle across the map. Release it and the needle settles into a detent; only then does the route light from the needle toward the enamel seal. Arrow keys step; Home and End jump; Escape cancels a pending selection. Reduced-motion mode shows the chosen route immediately.

```html
<script defer src="./wayfinder.js"></script>
<fellowship-wayfinder name="route" value="1"></fellowship-wayfinder>
```

- `.value`: numeric route index (`0–2`); a programmatic assignment is silent and immediate.
- `.status`: human-readable destination.
- `input` and `change`: emitted once each after a user selection commits; `detail` carries `kind`, `value`, and `status`.
- `sound`: optional contact sound. Off by default. The browser synthesizes the contact and chime; there are no external recordings.
- `disabled`: prevents interaction. With `name`, the current index is submitted by its enclosing form. Reset restores the initial attribute.

[Open the demo](index.html) · [Original model source](../making-of/wayfinder/model.py)
