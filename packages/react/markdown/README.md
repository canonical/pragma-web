# @canonical/markdown-react

Renders text written by anyone through design-system elements, in React, on
the server and in the browser. A text is GitHub-flavoured Markdown with
GitHub-style admonitions; the components map decides how each element is
drawn, and which tags, if any, the text may use. Full MDX pages, compiled at
build time, render through the same map.

Reading a text is done by `@canonical/markdown-core`, which uses no framework;
this package draws. Rendering is synchronous, so a server render and a client
render produce the same markup. The package knows nothing about routing: a
router-aware link is the consumer's `a` entry in the components map.

## Installation

```bash
bun add @canonical/markdown-react
```

Requires React 19. The default components import their own CSS, as every
design-system component does, so the package is consumed through a bundler
(Vite, for instance). For server rendering, bundle `@canonical/*` packages
rather than leaving them external, so the CSS imports are handled.

## Quick start

```tsx
import { Markdown } from "@canonical/markdown-react";

export default function ReleaseNotes({ notes }: { notes: string }) {
  return (
    <article>
      <Markdown source={notes} />
    </article>
  );
}
```

`Markdown` renders the text's elements as a fragment, with no wrapper of its
own: put it inside whatever element the page needs.

## Three modes, one components map

| Mode | Who may write it | What it can hold | Runs code | How |
|---|---|---|---|---|
| Markdown | Anyone | GitHub-flavoured Markdown and admonitions | Never | `<Markdown source={text} />` |
| Markdown with tags | Anyone | The same, and the tags the map allows, with string attributes | Never | A capitalised key in `components` |
| MDX | Files in the repository only | Anything: imports, exports, expressions | Yes, by design | A `.mdx` file and `createMdxVitePreset` |

There is no mode flag. With no capitalised key in `components`, a text is
plain Markdown. A text written for a lower mode renders the same in a higher
one.

## Markdown with tags

```tsx
import { defaultComponents, Markdown } from "@canonical/markdown-react";

const components = { ...defaultComponents, Callout, Icon };

<Markdown source={text} components={components} />;
```

The capitalised keys, here `Callout` and `Icon`, are the tags a text may use:

```md
<Callout heading="Before you start">

Back up your **data** first. <Icon name="warning" />

</Callout>
```

- Attributes are quoted strings, or bare (`<Icon spin />` passes `true`). A
  tag's component receives them as props, with `children` and `node`
  (`MarkdownTagProps`).
- A tag may not carry an event handler (`on…`), `style`, `ref`, `key`,
  `children` or `dangerouslySetInnerHTML`. Its URL attributes (`href`,
  `src`, …) are guarded like a link's. `id` and `name` are passed as written:
  a component that puts them on an element decides what they may be.
- Only capitalised names are tags. Raw HTML (`<kbd>`, `<img>`) and anything
  that is not on the list, a brace value (`size={2}`), a spread, or a tag
  left open is an error.
- A text with any error renders as plain Markdown, where raw HTML never
  becomes live and the same words show. `Markdown` falls back silently;
  `readMarkdown` from `@canonical/markdown-core` returns the errors, with a
  line and column each, for showing to the author when the text is saved.
- A paragraph that holds only tags loses its `<p>`, as in MDX, so a block
  component is not drawn inside a paragraph. A tag in a line of text stays in
  its paragraph, so its component must render phrasing content (a `<span>`,
  a link, an icon), never a block such as a `<div>`, or the browser repairs
  the HTML and React discards the server's markup.

## Reading and drawing

`Markdown` is two steps. `readMarkdown`, from `@canonical/markdown-core`,
reads a text into its HTML syntax tree, as plain data and without React;
`MarkdownTree` draws such a tree, with no Markdown parser in its bundle.

```tsx
import { readMarkdown } from "@canonical/markdown-core";
import { MarkdownTree } from "@canonical/markdown-react";

// When the text is saved: read it once, show the errors, store the tree.
const { tree, errors } = readMarkdown(source, {
  tags: Object.keys(components),
});
const stored = JSON.stringify(tree);

// When the page renders: draw the stored tree.
<MarkdownTree tree={JSON.parse(stored)} components={components} />;
```

`MarkdownTree` trusts neither the tree nor where it was stored. Before
drawing, it runs `guardTree` from `@canonical/markdown-core/draw`: only text,
the elements Markdown produces and the tags `components` has a component for
are drawn; event handlers, `style` and other non-attribute properties are
dropped, unsafe URLs are emptied, and the tree is sanitised again with the
schema `readMarkdown` uses. A tag with no component is dropped, not drawn as
a bare element. Pass `sanitize={false}` only for a tree read with
`sanitize: false` from a trusted text.

A stored tree is eight to ten times the size of its source, and about three
times gzipped.

## Components

`components` maps a lower-case tag name to the component that renders that
HTML element, or to another tag name to render in its place, and a
capitalised name to a tag a text may use (see "Markdown with tags"). It
defaults to `defaultComponents`.

A map you pass **replaces** the defaults; it is never merged with them. To keep
the design-system elements and change one of them, spread them:

```tsx
import { defaultComponents, Markdown } from "@canonical/markdown-react";

const components = { ...defaultComponents, a: RouterLink };

<Markdown source={source} components={components} />;
```

To render a heading level as another, name the tag:

```tsx
// Comments are shown inside a page, so their headings must not outrank it.
const commentComponents = { h1: "h3", h2: "h3" } as const;
```

An override receives the native props of the element it replaces, plus
`node`, the syntax-tree element being rendered. `node` is not an HTML
attribute: take it out of the props you spread onto an element, or React writes
`node="[object Object]"` into the markup.

```tsx
import type { MarkdownElementProps } from "@canonical/markdown-react";

function RouterLink({ node, ...props }: MarkdownElementProps<"a">) {
  return <Link {...props} />;
}
```

Declare the map at module scope, so it is the same object on every render.

## Headings

Every heading gets an `id` slugged from its text and prefixed with
`user-content-`: `# Hello world` renders `<h1 id="user-content-hello-world">`,
and a second heading with the same text gets `user-content-hello-world-1`.

The prefix keeps the document's ids apart from the page's own, and from
global names a page's scripts rely on. It is the prefix GitHub uses and the
one GFM footnote ids carry. Headings get their ids after sanitising, so a
heading's id, like a footnote's, is the same with or without sanitising.

`extractHeadings`, from `@canonical/markdown-core`, lists a document's headings with those ids, for a table of
contents:

```tsx
import { extractHeadings } from "@canonical/markdown-core";

function TableOfContents({ source }: { source: string }) {
  return (
    <ul>
      {extractHeadings(source).map(({ id, depth, text }) => (
        <li key={id} data-depth={depth}>
          <a href={`#${id}`}>{text}</a>
        </li>
      ))}
    </ul>
  );
}
```

Each entry has the heading's `depth` (1 to 6), its `id`, and its `text` with
inline markup flattened. The "Footnotes" heading GitHub-flavoured Markdown
generates is not listed.

## Sanitising

`sanitize` defaults to `true`: the rendered HTML is filtered against a
GitHub-like allow-list, which removes scripts, event-handler attributes,
`style`, and links with unsafe protocols. Admonition markers and allowed tags
survive it.

Raw HTML in the source never becomes live markup, whatever `sanitize` says.
Sanitised, it is removed; with `sanitize={false}`, it is shown as literal text.
Turn sanitising off only for trusted texts whose generated attributes must
all survive.

Links and image sources are guarded whatever `sanitize` says: a URL is kept
when it is relative or uses `http`, `https`, `irc`, `ircs`, `mailto` or
`xmpp`, the protocols the allow-list accepts, and is emptied otherwise, so a
`javascript:`, `vbscript:` or `data:` URL never reaches the page.

## Admonitions

A blockquote whose first line is exactly one of the five GitHub markers
becomes an admonition. The marker is case-insensitive, and must be alone on its
line:

```md
> [!WARNING]
> Back up your data first.
```

| Marker           | Rendered as                                 |
|------------------|---------------------------------------------|
| `[!NOTE]`        | `Announcement`, `information`, "Note"       |
| `[!TIP]`         | `Announcement`, `success`, "Tip"            |
| `[!IMPORTANT]`   | `Announcement`, `information`, "Important"  |
| `[!WARNING]`     | `Announcement`, `warning`, "Warning"        |
| `[!CAUTION]`     | `Announcement`, `error`, "Caution"          |

The headings are English. To translate them, override `blockquote`: the
blockquote of an admonition carries its kind as `data-admonition`.

## MDX

MDX pages render through the same components map as `Markdown`, and compile
with the same presets, so a page's elements and heading ids are the same
whether its content is Markdown rendered at runtime or MDX compiled at build
time. Using MDX is an addition to the consumer's build contract, in three
parts.

1. Add the preset to the Vite configuration, before the React plugin:

   ```ts
   // vite.config.ts
   import { createMdxVitePreset } from "@canonical/markdown-react/mdx/vite";
   import react from "@vitejs/plugin-react";
   import { defineConfig } from "vite";

   export default defineConfig({
     plugins: [createMdxVitePreset(), react()],
   });
   ```

   The preset needs `vite` and `@mdx-js/rollup` installed (both optional peer
   dependencies: `bun add -d vite @mdx-js/rollup`) and runs only in the
   build: never import `@canonical/markdown-react/mdx/vite` from application
   code. It compiles `.mdx` files only; `.md` imports, `?raw` ones included,
   are left alone.

2. Declare `.mdx` modules for TypeScript:

   ```ts
   // src/mdx.d.ts
   declare module "*.mdx" {
     import type { ComponentType } from "react";

     const MdxPage: ComponentType;
     export default MdxPage;
   }
   ```

3. Mount `MdxProvider` above the pages, with the map you give `Markdown`:

   ```tsx
   import { defaultComponents } from "@canonical/markdown-react";
   import { MdxProvider } from "@canonical/markdown-react/mdx";

   const components = { ...defaultComponents, a: RouterLink };

   <MdxProvider components={components}>
     <App />
   </MdxProvider>;
   ```

   A page with no provider above it renders `defaultComponents`.

MDX is compiled from files that ship with the application, so it is not
sanitised.

MDX is compiled with the presets `readMarkdown` runs, so a text that is
valid in every mode draws the same as an MDX page as through `Markdown`.
Braces are the exception: MDX runs them as expressions, Markdown shows them.

## On the server

| Mode | Server render | When the text is saved | In the browser |
|---|---|---|---|
| Markdown, with or without tags | `Markdown` renders in the server pass; it is synchronous | `readMarkdown`: keep the source or the tree, return the errors to the author | Hydrates from the same source, or `MarkdownTree` draws the stored tree with no parser |
| MDX | Compiled at build time into the server and browser bundles | Not applicable | The compiled page hydrates |

- **Store the source or the tree, never rendered HTML.** Either draws the same
  markup on the server and in the browser; HTML would bypass every guarantee
  below.
- **Read when the text is saved, not on every request.** Reading is most of
  the work; drawing a stored tree is cheap.
- **Use the same components map on the server and in the browser.** A tag one
  side has and the other lacks makes React discard the server's HTML.
- **Never compile MDX from a text a user wrote.** MDX runs code. Users write
  Markdown, with tags if the application allows them.
- **Slow texts.** Some structures make the Markdown parser take time that
  grows faster than the text: unbounded, a few kilobytes of nested emphasis
  or link labels hold it for seconds, in plain Markdown as much as with tags.
  Before parsing, `readMarkdown` scans the text in linear time and refuses
  the known slow structures, and any text over 256 KiB (see "Limits" in
  `@canonical/markdown-core`). Measured: a text up to 64 KiB either reads in
  at most about twice the time of an ordinary 64 KiB text, or is refused in a
  few milliseconds. The scan covers known patterns and is not a proof, so a
  server should still read a user's text when it is saved, under a time
  limit, and never while answering a request.
- **What a refused text shows.** `Markdown` draws a text refused for a limit
  as written, in one paragraph of plain text: reading it as plain Markdown
  would run into the same slow structure. `readMarkdown` returns the error,
  with its line and column, for the author.

## In a client-only application

With no server, the browser reads. Two measured habits keep the page
responsive:

- **Load the reader lazily**, with `import()` after the page's shell has
  rendered, so it is not on the critical path. On a throttled connection
  this showed text sooner than loading it eagerly.
- **Read in a Web Worker you can stop.** Post the text to a worker that
  calls `readMarkdown`, post the tree back, and draw it with `MarkdownTree`.
  Terminate the worker after a time limit (250 ms kept a page responsive
  where reading on the main thread froze it for seconds), and start a new one
  for the next text.

Build the worker bundle with the `worker` export condition (for Vite,
`worker: { format: "es" }` with `resolve.conditions` including `"worker"`;
for esbuild or Bun, `--conditions=worker`). Built with the `browser`
condition, the HTML entity decoder the parser uses calls
`document.createElement`, and the worker throws `document is not defined` on
the first entity it reads. The `worker` build carries the full table of named
entities instead, about 12 KB more gzipped.

Read on both sides with this package. A different Markdown parser in the
browser than on the server disagrees on some markup in practice, and React
then discards the server's HTML.

## Guarantees

For any text, with tags or without, sanitised or not, on the server and after
hydration, and for any stored tree drawn by `MarkdownTree`:

| Guarantee | Proved by |
|---|---|
| No code runs: no script, frame, object, style element or event handler reaches the DOM | Hostile corpus after hydration; tampered trees |
| No executable link: every `href`, `src` and other URL attribute is relative or uses a safe protocol | The same, sanitised and not |
| Only allowed elements and tags: raw HTML never becomes live, a tag needs a component | The same |
| No global is shadowed by an id or name Markdown or a stored tree supplies (a tag's own component excepted) | Tampered trees |
| The browser keeps the server's HTML, given the same components | Server render then hydration, for every mode |
| A hostile text cannot overflow the stack | Depth limits on reading and drawing |
| A known slow structure is refused before parsing, in a few milliseconds | Every slow family at 64 KiB; a linear-time scan at 256 KiB |

## Public API

- `Markdown` — render a text through a components map.
- `MarkdownTree` — draw a tree read by `readMarkdown` through a components
  map, guarding it first.
- `defaultComponents` — the design-system elements `Markdown` uses by default.
- `MarkdownProps`, `MarkdownTreeProps` — their props.
- `MarkdownComponents` — the shape of a components map.
- `MarkdownElementProps` — the props an element override receives for its tag.
- `MarkdownTagProps`, `MarkdownTagComponent` — the props a tag's component
  receives, and the type of a tag's entry in the map.

From `@canonical/markdown-react/mdx`:

- `MdxProvider` — set the components map compiled MDX pages render through.
- `MdxProviderProps` — the props of `MdxProvider`.
- `useMDXComponents` — the hook compiled MDX pages call to read that map;
  application code does not need it.

From `@canonical/markdown-react/mdx/vite`:

- `createMdxVitePreset` — create the Vite plugin that compiles `.mdx` files.

Reading (`readMarkdown`, `extractHeadings`, the presets, the limits and their
types) is in `@canonical/markdown-core`, and is not re-exported here: one
import path per capability, as with `@canonical/router-core` and
`@canonical/router-react`.
