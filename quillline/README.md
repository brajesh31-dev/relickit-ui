# Quillline

A native note field in a hand-modeled dispatch tray. Type or paste onto the visible paper; the feather quill responds, and the capacity stays visible. The component makes no network requests and does not keep drafts after the page closes.

```html
<script defer src="./quillline.js"></script>
<fellowship-quillline name="note" maxlength="140" required></fellowship-quillline>
```

`.value` and `value` read or set the note, including line breaks. `maxlength` defaults to 140 and can be 1–2,000 browser string units. `required`, `disabled`, an accessible label, and form reset are supported. Local `input` and `change` events report the exact text; assignments are silent. The count and form input work with reduced motion. The component never submits the form.

[Launch demo](index.html) · [Original Blender model and interaction notes](../making-of/quillline/CHOREOGRAPHY.md)
