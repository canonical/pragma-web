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

## Serve an ordinary folder

Load **one** classic browser bundle. Use `dist/reading.js` for the eight reading elements. Use `dist/desk.js` when you also need diagrams, charts or frames. Both register their elements and expose `window.PragmaDesk`. Use individual package imports instead when bundling your own application.

The following example assumes the local reading bundle and `@canonical/styles/desk.css` are available beside the HTML. The syntax works when opened directly from disk. For CDN delivery, use pinned versions of the same files and keep local links accessible when requests fail.

```html
<!doctype html>
<html lang="en">
<head>
  <title>Studio notes</title>
  <link rel="icon" href="favicon.svg">
  <link rel="stylesheet" href="desk.css">
  <script defer src="reading.js"></script>
  <script defer src="pages.js"></script>
</head>
<body>
  <desk-menu id="navigation" searchable storage-key="studio">
    <strong slot="title">Studio notes</strong>
    <a href="index.html">Overview</a>
    <a href="research.html">Research</a>
  </desk-menu>
  <header>
    <desk-breadcrumbs for="navigation"></desk-breadcrumbs>
    <desk-grid-toggle for="canvas"></desk-grid-toggle>
    <desk-font-selector local></desk-font-selector>
    <desk-color-mode></desk-color-mode>
  </header>
  <main id="canvas">
    <h1>Studio notes</h1>
    <h2 id="scope">Scope</h2>
    <p>Read the notes from this week's session.</p>
  </main>
  <desk-outline for="canvas"></desk-outline>
</body>
</html>
```

In `pages.js`, supply the menu's own data. Relative links can share a descriptor across folders.

```js
const menu = document.getElementById("navigation");
menu.base = new URL(".", document.currentScript.src).href;
menu.items = [
  { label: "Overview", url: "index.html", icon: "favicon.svg" },
  { label: "Research", url: "research.html" }
];
```

The navigation stays in place. Fallback links remain readable before registration. To migrate from earlier releases, remove calls to `mountDesk` and `enhancePage`, author the regions directly and replace the old Lit stylesheet with the separate classless entry from `@canonical/styles`.

## Reading tools

- **Breadcrumbs** accepts authored children or a menu ID through `for`. Set `.ancestors` to an array of extra parent links, resolved against the menu base.
- **GridToggle** takes a CSS grid ID through `for`. Its button reports the current column count. Give it a `storage-key` to remember the overlay.
- **ColorMode** and **FontSelector** set the document color scheme and `--typography-font-family-default`. They share preferences by `storage-key` (default `pragma-desk`). Browser storage is best effort, particularly on file URLs. The font control requests only the chosen family from Google Fonts. Set `local` to rely on installed fonts or your own font faces.
- **Outline** takes the article ID through `for`. It reads nonempty h2 and h3 elements with IDs. Set `.hrefFor = id => "#/article~" + encodeURIComponent(id)` for a custom hash route. The outline follows article replacements and hides itself when there are no anchors.
- **CodeSnippet** colours its own text or an authored `pre` block, with a copy button. Set `filename` to show a header. The file extension, the `language` attribute or a `language-*` class names the language. Each grammar loads on first use. Beside a classic bundle, copy the `dist/languages` folder too.
- **Search** accepts the same `.items` as the menu, or a menu ID through `for`. Choose either a searchable menu or a standalone search field so the page has one keyboard destination. The first active control handles slash or Ctrl/Command K. Escape clears a query. Use `PragmaDesk.matcher(query)` to score a title, key and list of ancestor names yourself. Lower finite scores win.

For full-text search, supply the additional corpus in your application. Document results are appended to the immediately available navigation results. Duplicate destinations are omitted. Each new query aborts the previous request and a failed provider leaves the local results available.

```js
document.getElementById("search").provider = async (query, { signal }) => {
  const matches = await findInDocuments(query, { signal });
  return matches.map(({ title, url, excerpt }) => ({
    label: title, url, description: excerpt
  }));
};
```

## Components and maintenance

- [Menu](src/lib/Menu/README.md) and [search ranking](src/lib/Menu/Search.md)
- [Code snippet](src/lib/CodeSnippet/README.md), its languages and its colours
- [Frame](src/lib/Frame/README.md), [Motion frame](src/lib/MotionFrame/README.md) and [Gallery](src/lib/Gallery/README.md)

Run bun run build before bun link in this package. In a consumer project run bun link @canonical/lit-desk and copy the selected bundle from node_modules/@canonical/lit-desk/dist. Refresh the file after rebuilding. Keep attribution with redistributed copies.

Run bun run storybook for the shared Pragma Lit preview, including its theme, layout, density and accessibility controls. The host selector defaults to Pragma. Choose Standalone or Custom host to exercise the same elements without the Pragma stylesheet. The published desk bundle never imports that stylesheet. Run bun run check and bun run test for syntax, types, strict anatomy validation and rendered contracts. Anatomy URIs are local identifiers pending catalog registration. A repeated node represents any number of rows, irrespective of how a data algorithm computes their positions.

## Data views

| Question | Component |
| --- | --- |
| What work can proceed and what blocks it? | [Plan chart](src/lib/PlanChart/README.md) |
| What does each person need to do, and where do journeys overlap? | [Journey map](src/lib/JourneyMap/README.md) |
| How do adjacent layers of a model relate? | [Layer stack](src/lib/LayerStack/README.md) |
| Which layer handles each message? | [Request stack](src/lib/RequestStack/README.md) |
| Which verbs apply to each entity and how are they invoked? | [Grammar table](src/lib/GrammarTable/README.md) |
| What is a component made of, and how are its parts laid out? | [Anatomy stack](src/lib/AnatomyStack/README.md) (experimental) |
| What does one unit of work promise, and is that version approved? | [Implementation card](src/lib/ImplementationCard/README.md) (experimental) |

Keep the underlying account of the work in ordinary markup where possible. Each view accepts a fallback in its default slot. With valid data the rendered view replaces that slot.
