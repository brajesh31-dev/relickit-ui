# Scribe’s Folio

Three colored thumb tabs lift notes from a sewn vellum field book. The cover stays on the table while the selected leaf opens to the left. Press the same tab, pick **Fold back**, or press Escape to tuck it away. You can also open a different chapter directly.

```html
<script defer src="./scribes-folio.js"></script>
<fellowship-scribes-folio></fellowship-scribes-folio>
```

| Surface | Behavior |
| --- | --- |
| `value` attribute / `.value` property | `contour`, `tide`, `margin` or empty/omitted for closed. External writes are silent. |
| `.lastChapter` | Most recently shown chapter; closing the folio does not clear it. |
| `.status` | Current reader-facing summary. |
| `disabled` / `.disabled` | Turns off chapter and fold-back controls. |
| `open` or `close`, followed by `input` and `change` | Fired once each for an actual user selection. Each bubbles and crosses the shadow boundary; `detail` contains `value`, `previous`, and `status`. |

Tabs are real buttons positioned on the artwork. Use Tab to reach the controls and Enter or Space to activate them. Escape and Fold back return focus to the chapter you closed. Reduced motion shows the same notes with no animated travel. No sound, fonts, remote assets, or runtime dependencies.

Open [the demo](./index.html), or see [the source and choreography](../making-of/scribes-folio/CHOREOGRAPHY.md).
