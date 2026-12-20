# Courier’s Inlay

Press the copper pad on the dispatch bench to copy the engraved route code. The default is `FEN-7K`. A confirmed write turns the polished tablet over to its blue-green reverse. When permission is denied or the Clipboard API is missing, it stays face-up and displays **Select code** for a manual copy.

```html
<script defer src="./courier-inlay.js"></script>
<fellowship-courier-inlay copy-text="WEST &amp; FEN-7K"></fellowship-courier-inlay>
```

- Set `copy-text` in markup or assign `.value` from JavaScript. Removing the attribute or setting `.value = null` restores `FEN-7K`. Long text is visually shortened, but copied or selected in full. The value is captured at the moment of the press, even if the display changes before the browser finishes writing.
- `.value` reads the current text; `.status` reads the current feedback.
- `data-state` changes to `pending`, `copied`, or `unavailable` after an attempt starts.
- One bubbling, composed `copy-success` event with `detail.value` follows each successful clipboard write. A denied write, selecting the code, or clicking programmatically does not fire it.
- Tab to the copper pad, then use Space or Enter. Reduced motion replaces the flip with a single view change. The visible code is ordinary selectable HTML.

Clipboard writes require a browser that grants access in the current context (usually HTTPS or localhost). Some iframe policies block clipboard writes; the manual fallback is available there. The custom element writes only the displayed text and never reads the clipboard. Nothing is sent over the network.

[Demo](./index.html) · [Model and choreography](../making-of/courier-inlay/CHOREOGRAPHY.md)
