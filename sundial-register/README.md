# Sundial Register

A brass gnomon on a hand-cut sandstone dial. Five real radio controls are housed in the stone tabs along its foot. Selecting one sends the shadow through the hour marks and changes the light across the dial.

```html
<script src="./sundial-register.js"></script>
<fellowship-sundial-register name="daypart" value="noon"></fellowship-sundial-register>
```

- **Dayparts:** `dawn`, `morning`, `noon`, `afternoon`, `dusk`. The visible **Late** tab stands for **Late afternoon**. The default is `noon`.
- **Input:** click or tap a visible stone. With the keyboard, Tab to the selected radio, then choose with the arrow keys. Native radio behavior enforces a single selection, including when used by assistive technology.
- **Value:** `element.value` reads or sets a daypart ID. An invalid value falls back to `noon`. Setting `value` also updates the reset default. Form submission uses the host's `name` and committed value.
- **Events:** choosing a different stop sends one bubbling, composed `change` with `detail: {value, previous, daypart, index}`. Choosing the same stop, resetting the form or setting the property does not emit `change`.
- **Preferences:** `disabled` or a disabled ancestor fieldset disables all five choices. Add `sound` for optional synthesized brass contact. Reduced motion changes the calibrated pose and warmth immediately rather than sweeping the shadow.

[Standalone demo](./index.html) · [Making of](../making-of/sundial-register/CHOREOGRAPHY.md)
