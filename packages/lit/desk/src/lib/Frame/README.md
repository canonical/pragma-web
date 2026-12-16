# Frame

Import `@canonical/lit-desk/Frame` to register `desk-frame`. Keep the drawing and its explanation in the same piece of editable HTML.

```html
<desk-frame id="C9" href="./board.html">
  <iframe src="./board.html" title="Task list on desktop"
          width="1120" height="445"></iframe>
  <strong slot="caption">Reading across the page</strong>
  <p slot="notes">The selected task and its due date stay visible together.</p>
</desk-frame>
```

- A unique HTML `id` gives readers a link to this frame. Optional `href` opens a full-size destination in a new tab.
- The default slot accepts native HTML. Use `alt` for images and `title` for iframes. With no dimensions the content flows naturally. Set just `width` on a block of HTML to limit its measure while letting it grow taller.
- For a fixed viewport use both `width` and `height` in CSS pixels. A direct image, iframe, canvas or video supplies its own numeric attributes unless overridden on the host. Include the whole drawing in those dimensions. The viewport scales down proportionally and never grows beyond its original size. The frame cannot measure a remote iframe's document.
- Both `caption` and `notes` are optional slots. Their text stays at reading size and moves beside the work when space permits. The threshold is 39rem for a portrait or flowing work and 84rem for landscape.

Use `desk-frame::part(legend)` for local styling. Other parts are `frame`, `artwork`, `surface`, `reference` and `open`. The component works with or without the desk page stylesheet.
