# Lamplighter’s Collar

A manually modeled iron lamp fitting with a rotating brass lever and six iris leaves. Turn the collar and the aperture opens to expose amber glass; the visible light changes with the aperture rather than with a loading animation.

```html
<script defer src="./lamplighter-collar.js"></script>
<fellowship-lamplighter-collar name="light" value="38"></fellowship-lamplighter-collar>
```

- Drag the marked handle, tap the outer ring or use the native range’s arrow keys, Home and End. Tapping the center advances twelve points.
- `.value` is an integer from 0 to 100; `.status` displays the percentage. A `name` includes the value in a form.
- `input` delivers live changes while adjusting; `change` records a committed adjustment. Escape cancels a held gesture. Programmatic changes and form reset are silent.
- `sound` opts into a short contact tone at either stop. `disabled` stops gesture input, and reduced motion applies the selected aperture immediately.

[Open the demo](index.html) · [Original model](../making-of/lamplighter-collar/model.py) · [Interaction notes](../making-of/lamplighter-collar/CHOREOGRAPHY.md)
