# Signal Pennant

Pull the clay bead or tap the visible stand to raise or lower a juniper pennant. Releasing a short drag leaves its value unchanged. The cloth unfolds only after the halyard takes up the slack.

```html
<script defer src="./signal-pennant.js"></script>
<fellowship-signal-pennant name="displayed"></fellowship-signal-pennant>
```

The switch value is `0` (lowered) or `1` (displayed). Use `name` for form submission. The `.value` property restores state silently. The native switch supports Space and Enter, Escape cancels a motion before commitment, and `change` fires once with `detail.kind`, `value`, `previous` and `status`. With `sound` the rope makes a short synthesized contact sound. No audio is external, and reduced motion settles immediately.

[Demo](index.html) · [Original model](../making-of/signal-pennant/model.py) · [Choreography](../making-of/signal-pennant/CHOREOGRAPHY.md)
