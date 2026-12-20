# Travel Loom

A multi-selection control made from an original walnut loom with three loaded shuttles. Tap **Juniper**, **Woad**, or **Madder** to weave the strand in, or tap again to lift it out. The warp is rendered geometry and the shuttles have their own Blender passes.

```html
<script defer src="./travel-loom.js"></script>
<fellowship-travel-loom name="threads" value="0"></fellowship-travel-loom>
```

The form value is a mask: Juniper is `1`, Woad is `2`, Madder is `4`; add the selected values. Programmatic updates and form reset are immediate and silent. The native checkboxes support Tab and Space. The resulting `input` and `change` carry `detail.value`, `detail.status`, `detail.thread`, and `detail.selected` once the shuttle contacts the selvage. Use `sound` to opt in to synthesized yarn contact, or `disabled` to disable interaction.

[Live page](index.html) · [Model source](../making-of/travel-loom/model.py) · [Choreography](../making-of/travel-loom/CHOREOGRAPHY.md)
