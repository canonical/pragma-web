# @canonical/markdown-svelte

Renders text written by anyone through design-system elements, in Svelte 5,
on the server and in the browser. A text is GitHub-flavoured Markdown with
GitHub-style admonitions; the components map decides how each element is
drawn, and which tags, if any, the text may use.

Reading a text is done by `@canonical/markdown-core`, which uses no framework;
this package draws. It is the Svelte counterpart of `@canonical/markdown-react`:
the same reader, the same guard and the same conventions, so a text or a
stored tree draws the same document in both. Rendering is synchronous, so a
server render and a browser render produce the same markup.

## Installation

```bash
bun add @canonical/markdown-svelte @canonical/styles
```

Requires Svelte 5. Import `@canonical/styles` first in the application's
entry. The default elements import their own CSS, as every design-system
component does, so the package is consumed through a bundler that compiles
Svelte (Vite with `@sveltejs/vite-plugin-svelte`, or SvelteKit).

## Quick start

```svelte
<script lang="ts">
  import { Markdown } from "@canonical/markdown-svelte";

  const { notes }: { notes: string } = $props();
</script>

<article>
  <Markdown source={notes} />
</article>
```

`Markdown` draws the text's elements with no wrapper of its own: put it inside
whatever element the page needs.

## Two modes, one components map

| Mode | Who may write it | What it can hold | Runs code | How |
|---|---|---|---|---|
| Markdown | Anyone | GitHub-flavoured Markdown and admonitions | Never | `<Markdown source={text} />` |
| Markdown with tags | Anyone | The same, and the tags the map allows, with string attributes | Never | A capitalised key in `components` |

There is no mode flag. With no capitalised key in `components`, a text is
plain Markdown. A text written as plain Markdown renders the same with tags
allowed.

There is no MDX counterpart. MDX runs code by design and is compiled from
files in the repository; in a Svelte application, a page written by the team
is a `.svelte` component. Texts written by users are Markdown, with tags if
the application allows them.

## Markdown with tags

```svelte
<script lang="ts">
  import { defaultComponents, Markdown } from "@canonical/markdown-svelte";
  import Callout from "./Callout.svelte";
  import Icon from "./Icon.svelte";

  const components = { ...defaultComponents, Callout, Icon };
  const { text }: { text: string } = $props();
</script>

<Markdown source={text} {components} />
```

The capitalised keys, here `Callout` and `Icon`, are the tags a text may use:

```md
<Callout heading="Before you start">

Back up your **data** first. <Icon icon="warning" />

</Callout>
```

A tag's component receives each of the tag's attributes as a prop of its own,
named as the text wrote it (`heading`, `iconSet`), a string, or `true` for a
bare attribute (`<Icon spin />`). What the tag holds is passed as the
`children` snippet, which is absent for an empty tag (`MarkdownTagProps`).
Name the props the component uses and set each one where it belongs; do not
spread the props onto an element, since they are whatever the text wrote:

```svelte
<!-- Callout.svelte -->
<script lang="ts">
  import { Announcement } from "@canonical/svelte-ds-global";
  import type { MarkdownTagProps } from "@canonical/markdown-svelte";

  const { heading, children }: MarkdownTagProps = $props();
</script>

<Announcement heading={typeof heading === "string" ? heading : undefined}>
  {@render children?.()}
</Announcement>
```

What a text may write is decided by `readMarkdown`, and is the same as for the
React package:

- Attributes are quoted strings, or bare. A name is spelled in lower camel
  case (`href`, `iconSet`) or as a lower-case `data-…` or `aria-…` name. A tag
  may not carry an event handler, `style`, `ref`, `key`, `children` or
  `dangerouslySetInnerHTML`, in any case; an `id` or `name` must contain a
  hyphen.
- Every attribute that may hold a URL is guarded like a link's, whatever its
  case and whatever the tag.
- Only capitalised names are tags. Raw HTML (`<kbd>`), a tag not in the map,
  a brace value (`size={2}`), a spread, or a tag left open is an error, and a
  text with any error renders as plain Markdown, silently. `readMarkdown`
  returns the errors, with a line and column each, for showing to the author
  when the text is saved.
- A paragraph that holds only tags loses its `<p>`. A tag in a line of text
  stays in its paragraph, so its component must render phrasing content (a
  `<span>`, a link, an icon), never a block such as a `<div>`, or the browser
  repairs the HTML and hydration no longer matches the server's markup.

## Reading and drawing

`Markdown` is two steps. `readMarkdown`, from `@canonical/markdown-core`,
reads a text into its HTML syntax tree, as plain data; `MarkdownTree` draws
such a tree, with no Markdown parser in its module graph.

```svelte
<script lang="ts">
  import { MarkdownTree } from "@canonical/markdown-svelte";
  import { components } from "./components.js";

  // When the text was saved:
  //   const { tree, errors } = readMarkdown(source, { tags: Object.keys(components) });
  //   store JSON.stringify(tree), show the errors to the author.
  const { stored }: { stored: string } = $props();
</script>

<MarkdownTree tree={JSON.parse(stored)} {components} />
```

`MarkdownTree` trusts neither the tree nor where it was stored. Before
drawing, it runs `guardTree` from `@canonical/markdown-core/draw`: only text,
the elements Markdown produces and the tags `components` has a component for
are drawn; event handlers, `style` and other non-attribute properties are
dropped, unsafe URLs are emptied, and the tree is sanitised again with the
schema `readMarkdown` uses. A tag with no component, or whose entry is
`undefined`, is dropped. Pass `sanitize={false}` only for a tree read with
`sanitize: false` from a trusted text.

## Components

`components` maps a lower-case tag name to the component that renders that
HTML element, or to another tag name to render in its place, and a
capitalised name to a tag a text may use. It defaults to `defaultComponents`.

A map you pass **replaces** the defaults; it is never merged with them. To
keep the design-system elements and change one, spread them:

```ts
const components = { ...defaultComponents, a: RouterLink };
// Comments are shown inside a page, so their headings must not outrank it.
const commentComponents = { h1: "h3", h2: "h3" } as const;
```

An element override receives, each by name, the attributes Markdown produces,
spelled as HTML spells them (`id`, `class`, `href`, `title`, `src`, `alt`,
`align`, `type`, `checked`, `disabled`, `start`, `data-footnote-ref`,
`data-footnote-backref`, `data-footnotes`, `data-admonition`,
`aria-describedby`, `aria-label`), each `undefined` when the element does not
carry it, and its content as the `children` snippet (`MarkdownElementProps`).
Name the ones the override uses and set them one by one:

```svelte
<!-- RouterLink.svelte -->
<script lang="ts">
  import type { MarkdownElementProps } from "@canonical/markdown-svelte";

  const { href, title, id, class: className, children }: MarkdownElementProps =
    $props();
</script>

<a {href} {title} {id} class={className} data-sveltekit-preload-data>
  {@render children?.()}
</a>
```

The package draws every element the same way: each attribute is set by name,
and no bag of properties from a document or a stored tree is ever spread onto
an element. A property not in that list is not drawn.

Declare the map at module scope, or once per component, so it is the same
object on every render. Use the same map on the server and in the browser.

## Headings and admonitions

Every heading gets an `id` slugged from its text and prefixed with
`user-content-`; `extractHeadings`, from `@canonical/markdown-core`, lists them
for a table of contents. An admonition (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`,
`[!WARNING]`, `[!CAUTION]`) renders as the design system's `Announcement`,
with the criticality and English heading the React package uses; override
`blockquote` to translate them: an admonition's blockquote carries its kind as
`data-admonition`.

## On the server

| Mode | Server render | When the text is saved | In the browser |
|---|---|---|---|
| Markdown, with or without tags | `Markdown` renders in the server pass, with `svelte/server`'s `render` or in a SvelteKit page; it is synchronous | `readMarkdown`: keep the source or the tree, return the errors to the author | Hydrates from the same source, or `MarkdownTree` draws the stored tree with no parser |

- **Render in the server pass.** Nothing is awaited, so the markup is complete
  in the first response, and hydration adopts it.
- **Store the source or the tree, never rendered HTML.** Either draws the same
  markup on the server and in the browser; stored HTML would bypass every
  guarantee below. This package never draws HTML from a string: it does not
  use `{@html}`.
- **Read when the text is saved, not on every request.** Reading is most of
  the work; drawing a stored tree is cheap.
- **Slow texts: read under a time limit.** Some texts of a few kilobytes
  hold the Markdown parser for seconds. Read a user's text when it is saved,
  in a worker or process the server stops after a time limit, and never while
  answering a request; in a client-only application, read in a Web Worker you
  can terminate, post the tree back and draw it with `MarkdownTree`. Before
  parsing, `readMarkdown` refuses any text over 64 KiB and scans for the slow
  structures known so far; the scan is a first line, not a bound, so the time
  limit is the guarantee. A refused text is drawn as written, in one
  paragraph of plain text.

Svelte writes hydration markers (HTML comments) into server markup, which
makes the markup of a document three to four times its size before
compression.

## Guarantees

For any text, with tags or without, sanitised or not, on the server and after
hydration, and for any stored tree drawn by `MarkdownTree`:

| Guarantee | Proved by |
|---|---|
| No script, frame, object, form, style element, `style` attribute or event handler reaches the DOM | Hostile corpus after hydration, also with a tag component that spreads every prop onto an element (the pattern not to follow); tampered trees, sanitised and not |
| No executable URL: every attribute that may hold one is relative or uses `http`, `https`, `irc`, `ircs`, `mailto` or `xmpp` | The same |
| Raw HTML never becomes live; only the elements Markdown produces and the tags with a component are drawn | The same |
| No `id` or `name` without a hyphen is drawn from a text or a stored tree | The same |
| No value from a document reaches a `style`: a table cell's alignment is the `align` attribute | The parity and tampered-tree tests |
| A property of a stored tree outside the attributes Markdown produces (`innerHTML`, `textContent`, `tabIndex`) is not drawn | Tampered trees drawn on the server and in the browser |
| The browser keeps the server's elements, given the same components and package version | Server render then hydration, for every mode and every feature document |
| A deeply nested tree cannot overflow the stack | The guard's depth limit, and a tree 10,000 deep |

Every decision about what is safe is made by `@canonical/markdown-core`; this
package only picks and spells the guarded attributes for Svelte. Its own
components never spread a document's attributes onto an element: each sets
the attributes it uses by name. A component you put in the map receives the
attributes that pass, and is trusted with what it does with them; one that
spreads them onto an element is trusted with whatever a text writes.

## Public API

- `Markdown` — render a text through a components map.
- `MarkdownTree` — draw a tree read by `readMarkdown` through a components
  map, guarding it first.
- `defaultComponents` — the design-system elements `Markdown` uses by default.
- `MarkdownProps`, `MarkdownTreeProps` — their props.
- `MarkdownComponents` — the shape of a components map.
- `MarkdownElementProps`, `MarkdownElementAttributes` — the props an element
  override receives, and the attributes among them.
- `MarkdownTagProps`, `MarkdownTagComponent` — the props a tag's component
  receives, and the type of a tag's entry in the map.

Reading (`readMarkdown`, `extractHeadings`, the limits and their types) is in
`@canonical/markdown-core`, and is not re-exported here.

## How it differs from the React package

- **No MDX.** There is no `./mdx` entry, no provider and no build preset.
- **Children are a snippet.** A tag or element override receives `children`
  as a Svelte snippet, absent when the element is empty, and renders it with
  `{@render children?.()}`.
- **No `node` prop.** Overrides receive attributes and `children` only.
- **A fixed set of attributes, by name.** An element is drawn with the
  attributes Markdown produces, each set by name with its HTML spelling
  (`class`, not `className`); any other property of a tree is not drawn.
- **Inline code is a plain `<code>`.** The Svelte design system has no
  inline-code element yet; the React package draws `InlineCode`.
- **A table cell's alignment is the `align` attribute**, where the React
  package draws a `text-align` style, so no value from a tree reaches a style.
- **A tag whose entry is `undefined` is not drawn**, rather than drawn as a
  bare element.
