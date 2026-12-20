# Market Balance

A grocer’s two-pan instrument with a cast iron pillar, walnut foot, machined brass pivots and enameled counterweight. The browser control is a native slider dressed as the scale’s brass calibration knob.

```html
<script src="./market-balance.js"></script>
<fellowship-market-balance name="left-pan" value="50"></fellowship-market-balance>
```

- Drag the brass knob or tap its backplate to set an allocation. Left and right always add up to 100. The weighted side drops as the opposite pan lifts.
- Tab to the knob, then use the arrow keys, Page Up/Page Down or Home/End. The slider announces both percentages.
- The `value` property reads and sets the integer left allocation, from 0 to 100. The default is 50; setting the property changes the form reset default. Form submission serializes the committed left allocation under `name`.
- A completed drag, tap, or keyboard change emits one bubbling, composed `change`; `detail` includes `{value, previous, left, right}`. Pointer previews do not write the form value. Escape, pointer cancellation, or releasing vertically clear of the instrument during a drag restores the committed value. No-op interactions, programmatic updates and resets emit no change.
- Add `disabled` to disable interaction, or `sound` to opt into its locally synthesized stop sound. Reduced motion removes easing and overshoot but keeps the meaningful position change.

[Live demo](./index.html) · [Making of](../making-of/market-balance/CHOREOGRAPHY.md)
