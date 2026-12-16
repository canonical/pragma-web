# Gallery

Import `@canonical/lit-desk` to register the gallery and both kinds of frames. The narrower `@canonical/lit-desk/Gallery` import registers only `desk-gallery`.

```html
<desk-gallery layout="pairs">
  <desk-frame id="C1">
    <img src="./board.svg" alt="Board with row four selected" width="360" height="610">
    <strong slot="caption">Before removal</strong>
  </desk-frame>
  <desk-frame id="D9">
    <img src="./undo.svg" alt="Undo in place of row four" width="360" height="564">
    <strong slot="caption">After removal</strong>
  </desk-frame>
</desk-gallery>
```

Place [frames](../Frame/README.md) and [motion frames](../MotionFrame/README.md) directly in reading order. Change the `layout` attribute or property while a clip plays to rearrange the same elements.

| Layout | When to use it | Placement |
| --- | --- | --- |
| `pairs` (default) | Compare neighbours | At most two works per row. Landscape works take the full row. |
| `wall` | Scan a collection | As many works as fit. Landscape works span two places when available. |
| `study` | Read detailed annotations | One work per row. Each frame decides when its legend fits alongside. |

One place takes at least four intrinsic columns and their three gutters, or all available space on a narrow canvas. The defaults are `--grid-col-min: 100px` and `--grid-gutter: 1rem`. The gallery never crops, stretches or reorders works to fill gaps. Rows start at the top and the tallest work determines where the next row begins.
