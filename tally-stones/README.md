# Tally Stones

A wooden tally tray with five polished river pebbles, individual brass-lined pockets, and a traveling bronze pawl. The pictured plus and minus knobs are the actual control surfaces.

```html
<script src="./tally-stones.js"></script>
<fellowship-tally-stones name="tally" value="0"></fellowship-tally-stones>
```

- Press the brass **+** to put the next stone in a numbered groove. Press **−** to retrieve the last counted stone. The pawl indexes the last filled position. No change is possible below 0 or above 5.
- Tab to either knob and use Space or Enter. Left/Down/− retrieve a stone, and Right/Up/+ seat one, when either knob has focus. At a bound the relevant control stays focusable and exposes an unavailable state.
- `value` is an integer from 0 through 5. The default is 0. Assigning it changes the value and the form-reset default; invalid values fall back to zero, and numbers are rounded then clamped.
- The form submits the committed count under the provided `name`. Every user step that changes the count emits exactly one bubbling, composed `change` with `detail: {value,previous,delta}`. Programmatic updates, blocked attempts and reset do not emit changes.
- Add `disabled` to disable, or `sound` for the optional synthesized stone-on-oak contact. Reduced-motion mode keeps the same counting semantics and snaps to the physical end pose.

[Try Tally Stones](./index.html) · [Making of](../making-of/tally-stones/CHOREOGRAPHY.md)
