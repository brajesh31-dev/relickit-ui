# Field Seal

An original iron press for recording whether something has been reviewed. Pull the brass arm down; after resistance the metal ram lands on the wax and leaves an impression. Pulling part way and letting go makes no change. The paper tab lifts the seal back off without deleting the underlying item.

```html
<script defer src="./field-seal.js"></script>
<fellowship-field-seal name="reviewed"></fellowship-field-seal>
```

- `.value`: `0` (awaiting review) or `1` (sealed). Setting it directly restores that state without effects.
- `.status`: a readable description of the committed state.
- `value`, `name`, `disabled`, `sound`: initial state, form field, interaction disable, and optional contact audio.
- `seal` or `revoke`, then `input` and `change`: emitted once per committed action with `detail.kind`, `detail.value`, and `detail.status`.

Keyboard: use Enter or Space on the lever or paper tab. Escape cancels an uncommitted lever press. With reduced motion the correct wax state appears without travel. The visual passes come from original geometry rather than a stock photograph; see [model and timing notes](../making-of/field-seal/CHOREOGRAPHY.md).
