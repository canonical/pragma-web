# Motion frame

Import `@canonical/lit-desk/MotionFrame` to register `desk-motion-frame`. The component mounts one `@canonical/motion-control` player and includes its stylesheet. The frame holds its own snapshots and scene, so two players can use the same snapshot names.

```html
<desk-motion-frame id="C1-D9" width="360">
  <div data-frame="before"><p class="row">4　 Collect the birthday cake</p></div>
  <div data-frame="after"><p>Task completed. Undo</p></div>
  <script type="application/json">
    {
      "id": "remove",
      "title": "Remove a row",
      "steps": [
        {"frame": "before", "hold": 1000, "say": "Row 4 is selected."},
        {"do": "slide", "on": ".row", "to": "end", "depth": "deep", "ms": 1100},
        {"frame": "after", "hold": 2200, "say": "Undo takes its place."}
      ]
    }
  </script>
  <strong slot="caption">Sliding a row away</strong>
  <p slot="notes">A full slide removes the row and reveals Undo.</p>
</desk-motion-frame>
```

Use trusted, self-contained markup for each drawing. The player copies the **contents** of each `data-frame` element into a shadow root. Put gesture targets and styles inside the wrapper. Page selectors and listeners on the original drawing do not carry over. Supply image dimensions so the player can fit the tallest snapshot before assets load. Keep the notes or a transcript available to readers who skip playback.

In JavaScript, assign a motion-control `Scene` to the `scene` property to override inline JSON. The optional `profile` property accepts `ProfileOptions` for device shells, translated controls and gesture hooks. Replace either object when editing it. Missing frames, invalid JSON and unresolved gesture targets show an error next to the original drawings.

- Playback starts paused. The boolean `autoplay` attribute requests playback on entering view, unless the reader prefers reduced motion. Leaving the viewport suspends an active clip. An explicit pause survives scrolling.
- `width` limits the player width and defaults to 360 CSS pixels. The screen fits the tallest drawing at the available width. An optional `height` sets its minimum, excluding playback controls. Supply both dimensions for a landscape clip in a gallery.
- Use the same `id`, `href`, `caption` and `notes` as [Frame](../Frame/README.md). The host id supplies the page link. The scene title labels the player. Style the player's wrapper with `::part(player)`.
