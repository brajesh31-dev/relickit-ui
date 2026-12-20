# Archivist’s Index

Search a fictional desk catalogue of five field notes. Select an engraved slip with mouse, touch or keyboard, or press Enter when only one note matches. The brass frame follows the slip and the selection is announced.

```html
<script defer src="./archivists-index.js"></script>
<fellowship-archivists-index name="note"></fellowship-archivists-index>
```

- `.value`, `value`: selected ID (`ford`, `cairn`, `orchard`, `mill`, `watch`) or empty. Silent programmatic values and form reset are supported.
- `filter`: query and count of matching notes; it never changes the selected ID. No request is sent off-device.
- `input` and `change`: emitted once per new user selection; detail includes the ID and readable status.
- Keyboard: Enter selects the only result; Down from search goes to the first result, then Up or Down moves through matches. Escape clears a query or returns focus to the search slot.
- `name` adds the selected ID to the form. `disabled` disables search and cards. Reduced motion skips the spring.

[Open demo](index.html) · [Original artwork and timing](../making-of/archivists-index/CHOREOGRAPHY.md)
