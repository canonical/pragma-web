# @canonical/lit-desk

Start with HTML. Use a component for an interaction that deserves its own keyboard, layout or playback behavior. Every desk can open from disk. No server, router or global design system stylesheet is required.

## Use a single component

```js
import "@canonical/lit-desk/Menu";
document.querySelector("desk-menu").items = [
  { label: "Overview", url: "index.html" },
  { label: "Studio", url: "studio.html", items: [
    { label: "Frame studies", url: "frames.html" }
  ] }
];
```

```html
<desk-menu searchable storage-key="studio:menu">
  <strong slot="title">Studio notes</strong>
  <a href="index.html">Overview</a>
  <a href="studio.html">Studio</a>
</desk-menu>
```

Use the individual modules with a bundler. For a folder of plain pages copy dist/desk.js and dist/desk.css beside your pages, keeping the script separate from your own desk.js. Load them as a classic script and a stylesheet. The script registers all elements and exposes window.PragmaDesk. The existing tab list still works if no upgrade is requested.

## Page layout

Import @canonical/lit-desk/desk.css once for a hand-written shell. See src/Page.stories.ts for the markup and call enhancePage(root, key) once after rendering. Its return value removes listeners and observers. Alternatively call PragmaDesk.mountDesk(window.desk, baseURL) after parsing a generated desk with a top-level data-desk-nav and main. baseURL is the absolute URL of its manifest script. The scaffold can set navigationItems and presentation on window.desk to customize the menu independently of the tabs.

The menu and page canvas scroll separately. Breadcrumbs, the grid switch, color mode and font selectors are ordinary HTML. Place main inside .desk-grid. Tracks grow in groups of four. Direct children span up to eight, .desk-wide spans all, and .desk-cards children span four. A .desk-header contains a title block and a dl in the final four tracks when twelve fit. Token overrides inherit from the host. See src/styles/desk.css for defaults.

## Components and maintenance

- [Menu](src/lib/Menu/README.md) and [search ranking](src/lib/Menu/Search.md)
- [Frame](src/lib/Frame/README.md), [Motion frame](src/lib/MotionFrame/README.md) and [Gallery](src/lib/Gallery/README.md)

Run bun run build before bun link in this package. In a consumer project run bun link @canonical/lit-desk and copy the two files from node_modules/@canonical/lit-desk/dist. Refresh both files together after rebuilding. Keep attribution with redistributed copies.

Run bun run storybook for the shared Pragma Lit preview, including its theme, layout, density and accessibility controls. The host selector defaults to Pragma. Choose Standalone or Custom host to exercise the same elements without the Pragma stylesheet. The published desk bundle never imports that stylesheet. Run bun run check and bun run test for syntax, types, strict anatomy validation and rendered contracts. Anatomy URIs are local identifiers pending catalog registration. A repeated node represents any number of rows, irrespective of how a data algorithm computes their positions.

## Data views

| Question | Component |
| --- | --- |
| What work can proceed and what blocks it? | [Plan chart](src/lib/PlanChart/README.md) |
| What does each person need to do, and where do journeys overlap? | [Journey map](src/lib/JourneyMap/README.md) |
| How do adjacent layers of a model relate? | [Layer stack](src/lib/LayerStack/README.md) |
| Which layer handles each message? | [Request stack](src/lib/RequestStack/README.md) |
| Which verbs apply to each entity and how are they invoked? | [Grammar table](src/lib/GrammarTable/README.md) |

Keep the underlying account of the work in ordinary markup where possible. Each view accepts a fallback in its default slot. With valid data the rendered view replaces that slot.
