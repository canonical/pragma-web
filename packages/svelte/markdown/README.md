# @canonical/markdown-svelte

> **Stability: experimental.** This package's API is under review and may
> change in any release, without a breaking-change notice, until that review
> is done. One open question is how natural the SvelteKit integration should
> be without making Kit a dependency, including whether an optional `./kit`
> entry is wanted later; for now there is none, only the recipe under "With
> SvelteKit". Reading and guarding come from `@canonical/markdown-core`, which
> is not experimental: what a text or a stored tree may draw does not depend
> on this package.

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
  case (`href`, `iconSet`) or as a lower-case `data-…` or `aria-…` name;
  `HREF` or `Href` is an error.
- Names that change what the page around the element does are refused, in
  any case: event handlers (`on…`), `style`, `ref`, `key`, `children`,
  `dangerouslySetInnerHTML`, `srcDoc`, `is`, `form` and `formAction`-style
  overrides, `httpEquiv`, `contentEditable`, `innerHTML`, `outerHTML`,
  `innerText`, `outerText`, `textContent`, `autoFocus`,
  `suppressHydrationWarning`, `suppressContentEditableWarning`, and every
  name an object inherits (`hasOwnProperty`, `constructor`, …). An `id` or
  `name` must contain a hyphen (`id="intro-note"`), so it cannot shadow a
  page global.
- No value may start with `javascript:`, `vbscript:`, `data:`, `blob:` or
  `file:`, whatever the attribute's name. An attribute that may hold a URL
  (the HTML URL attributes, and any name containing `href`, `src`, `action`
  or `base`) must hold a relative URL or an `http`, `https`, `irc`, `ircs`,
  `mailto` or `xmpp` one. The full rules are in `@canonical/markdown-core`.
- The package checks names and values. A component decides what it does
  with each prop: name the props it uses and pass each one on by name, as
  this package's own components do. A component that spreads unknown props
  onto an element is trusted with whatever passes: `srcSet`, `value`,
  `defaultValue` and `defaultChecked` all pass, and on an `<img>` or an
  `<input>` each one changes what the element loads or holds. In Svelte, a
  `srcSet` spread onto any element but an image also makes hydration throw,
  since Svelte reads `element.srcset`, which only images have.
- Only capitalised names are tags. A lower-case tag (`<kbd>`), a tag not in
  the map, a brace value (`size={2}`), a spread, or a tag left open is an
  error, and a text with any error renders as plain Markdown, silently.
  `readMarkdown` returns the errors, with a line and column each, for
  showing to the author when the text is saved.
- A paragraph that holds only tags loses its `<p>`. A tag in a line of text
  stays in its paragraph, so its component must render phrasing content (a
  `<span>`, a link, an icon), never a block such as a `<div>`, or the browser
  repairs the HTML and hydration no longer matches the server's markup.
- Declare what each tag's component draws in `tagKinds`, on both components:
  `block`, `inline` or `interactive`. A declared tag follows the placement
  rules of one element (a block tag those of a `blockquote`, an inline one
  those of an `em`, an interactive one those of an `a`): a block tag is
  taken out of a line of text, and an interactive tag never sits in a link
  or in another interactive tag, so the browser keeps the server's HTML. An
  undeclared tag sits wherever text may, and what it draws is its
  component's responsibility. A text placing a declared tag where its kind
  may not go is an error, and reads as plain Markdown; in a stored tree, the
  guard unwraps the tag instead.

  ```svelte
  <Markdown
    source={text}
    {components}
    tagKinds={{ Callout: "block", Icon: "inline", Button: "interactive" }}
  />
  ```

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

`MarkdownTree` trusts neither the tree nor where it was stored, and guards
every tree the same way: it has no `sanitize` prop. Before drawing, it runs
`guardTree` from `@canonical/markdown-core/draw`, which keeps only text, the
elements Markdown produces, each with the properties and values the reader
gives it (`ELEMENT_PROPERTIES`) and placed where the reader places them
(`ELEMENT_CONTENT`), and the tags `components` has a component for, with the
attributes a text may write. An unsafe URL is removed: a link without one
stays an anchor showing its text, and an image may have no `src`. An element
in a place the reader never puts it, or below an ancestor it may not have (a
link or a checkbox inside a link, `ELEMENT_EXCLUSIONS`), is unwrapped, so the
browser has nothing to move; a stored `input` is drawn only as a disabled
checkbox. A node object met twice is refused, and a tree past the node
budget (`MAX_TREE_NODES`) or the depth limit is cut there. A tag with no
component, or whose entry is `undefined` or `null`, is dropped.

Give `MarkdownTree` the `idPrefix`, `linkSchemes`, `tagKinds` and `limits`
the tree was read with. A stored tree deeper or larger than a text within
those limits could make, or a tree holding the same node twice, is not drawn
at all, never drawn cut short: `MarkdownTree` draws nothing and calls
`onLimit` with `"maxDepth"`, `"maxNodes"` or `"sharedNode"` (`GuardLimit`).
It is called while rendering, on the server too: record or log what it
reports, do not set state. `Markdown`
takes `limits` too, and draws a text past them as written, in one paragraph
of plain text. An `idPrefix` must match `^[A-Za-z][\w-]*$` and end with `-`
(`doc-`), or reading and drawing throw a `TypeError`: remove other
characters from a generated id and add the `-` before using it as one.

On `Markdown` and `readMarkdown`, `sanitize` only decides whether raw HTML in
the text is removed (the default) or shown as literal text; it never becomes
live either way.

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

An element override receives, each by name, the properties
`ELEMENT_PROPERTIES` lists for the element it replaces, spelled as HTML spells
them: `id`, `class`, `href`, `title`, `src`, `alt`, `align` (`left`, `center`
or `right`, on table cells), `type`, `checked`, `disabled`, `start`,
`data-footnote-ref`, `data-footnote-backref`, `data-footnotes`,
`data-admonition`, `aria-describedby`, `aria-label` (`MarkdownElementProps`).
An attribute the element does not carry is absent. Its content is the
`children` snippet. Name the ones the override uses and set them one by one:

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
an element. A property `ELEMENT_PROPERTIES` does not list for the element is
not drawn. A table cell's alignment is the `align` attribute, which the
table's stylesheet reads; no value from a document reaches a `style`.

Declare the map at module scope, or once per component, so it is the same
object on every render. Use the same map on the server and in the browser.

## Headings and admonitions

Every heading gets an `id` slugged from its text and prefixed with
`user-content-`, and with `idPrefix` before it when one is given: every id the
document draws, and every reference to one, starts with it. Give each
document on a page its own (`` `${$props.id()}-` `` is one), so their ids never
collide.
`extractHeadings(tree)`, from `@canonical/markdown-core/draw`, lists a tree's
headings with those ids, for a table of contents. An admonition (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`,
`[!WARNING]`, `[!CAUTION]`) renders as the design system's `Announcement`,
with the severity and English heading the React package uses; override
`blockquote` to translate them: an admonition's blockquote carries its kind as
`data-admonition`.

## Links to things of your own

A link's URL keeps only the six safe schemes. To let a text link to things
of your own with a scheme of yours, list it in `linkSchemes`: a Markdown link
(`[Button](ds:Button)`, a reference link, or `<ds:Button>`) keeps such an
`href` exactly as written, and the `a` override receives it by name. Images,
tags and literal autolinks never take these schemes, and listing
`javascript`, `vbscript`, `data`, `blob` or `file` throws a `TypeError`. Give
a `MarkdownTree` the same list as the reading its tree came from.

```svelte
<!-- Mention.svelte -->
<script lang="ts">
  import type { MarkdownElementProps } from "@canonical/markdown-svelte";
  import Chip from "./Chip.svelte";

  const { href, title, children }: MarkdownElementProps = $props();
</script>

{#if href?.startsWith("ds:")}
  <Chip {title}>{@render children?.()}</Chip>
{:else}
  <a {href} {title}>{@render children?.()}</a>
{/if}
```

```svelte
<Markdown
  source="Use a [Button](ds:Button) for the main action."
  components={{ ...defaultComponents, a: Mention }}
  linkSchemes={["ds"]}
/>
```

## With SvelteKit

Nothing in the package depends on SvelteKit: it imports only Svelte and
`@canonical/markdown-core`, never `$app/*` or `@sveltejs/kit`, and Kit is not
a peer dependency. A Kit application needs no adapter. Read the text on the
server in a `load` function and return the tree as page data; Kit serialises
it with devalue, and it comes back as the same plain data.

```ts
// +page.server.ts
import { readMarkdown } from "@canonical/markdown-core";
import { components } from "$lib/markdown.js";

export async function load() {
  const source = await getReleaseNotes();
  const { tree } = readMarkdown(source, { tags: components });
  return { tree };
}
```

```svelte
<!-- +page.svelte -->
<script lang="ts">
  import { MarkdownTree } from "@canonical/markdown-svelte";
  import { components } from "$lib/markdown.js";

  const { data } = $props();
</script>

<article>
  <MarkdownTree tree={data.tree} {components} />
</article>
```

The page draws the tree with no parser in its bundle, in the server render
and again on hydration. A link is a plain `<a href>`, which Kit's router
handles like any other. To set Kit's link options, override `a` and add the
attribute, naming the props you pass on, or set it on an element around the
document: Kit reads `data-sveltekit-*` attributes from a link's ancestors.

```svelte
<!-- $lib/KitLink.svelte -->
<script lang="ts">
  import type { MarkdownElementProps } from "@canonical/markdown-svelte";

  const { href, title, id, class: className, children }: MarkdownElementProps =
    $props();
</script>

<a {href} {title} {id} class={className} data-sveltekit-preload-data="hover">
  {@render children?.()}
</a>
```

```svelte
<article data-sveltekit-preload-data="hover">
  <MarkdownTree tree={data.tree} {components} />
</article>
```

Give each document on a page its own `idPrefix`, and give `MarkdownTree` the
prefix the tree was read with. A tree read in `load` needs a prefix known
there, such as one built from the document's slug, returned with the tree.
`$props.id()`, the same on the server and in the browser, serves when the
page reads the text itself with `Markdown`:
`` idPrefix={`${$props.id()}-`} ``.

The package's tests check a tree's round trip through devalue and the markup
drawn from it, and a server render hydrated with an `idPrefix` from
`$props.id()`; they do not run a Kit application.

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
- **Long or slow texts: read when saved, or in a worker you can stop.**
  Reading takes time about linear in the text on every slow family measured,
  and `readMarkdown` refuses a text over 64 KiB or nesting deeper than 128
  levels; that is a measurement, not a proof. Read a user's text when it is
  saved, or in a worker or process that can be stopped after a time limit,
  rather than while answering every request. In a client-only application,
  read in a Web Worker you can terminate, post the tree back and draw it
  with `MarkdownTree`. A refused text is drawn as written, in one paragraph
  of plain text.
- **What the browser loads.** The reader is about 55 KB gzipped in the
  browser, of which about 16 KB is the table of HTML entities. A page that
  only draws stored trees imports `MarkdownTree`, whose module graph holds no
  parser, and loads only the drawer.

Svelte writes hydration markers (HTML comments) into server markup, which
makes the markup of a document three to four times its size before
compression.

## Guarantees

For any text, with tags or without, with raw HTML removed or shown, on the server and after
hydration, and for any stored tree drawn by `MarkdownTree`:

| Guarantee | Proved by |
|---|---|
| No script, frame, object, form, style element, `style` attribute or event handler reaches the DOM | The core's hostile corpus and hostile stored trees after hydration, read and stored, also with tag components that spread every prop onto an element (the pattern not to follow) |
| No executable URL: every attribute that may hold one is relative or uses `http`, `https`, `irc`, `ircs`, `mailto` or `xmpp`; no tag value starts with `javascript:`, `vbscript:`, `data:`, `blob:` or `file:` | The same |
| No attribute that changes what the page around it does (`srcDoc`, `is`, `form` overrides, `httpEquiv`, `contentEditable`, `innerHTML` and the other content properties) is passed to a tag | The same |
| Raw HTML never becomes live; only the elements Markdown produces and the tags with a component are drawn | The same |
| An element is drawn only with the properties and values the reader gives it (`ELEMENT_PROPERTIES`), each set by name; no value from a document reaches a `style` | The hostile trees drawn as the corpus expects; a test that the drawer sets exactly the attributes the core lists |
| No `id` or `name` without a hyphen is drawn from a text or a stored tree | The hostile corpus and trees |
| No text or JSON tree can make reading or drawing throw (a getter or a proxy in a tree built in code can), whatever its attribute names, in a server render or in hydration | 480 seeded random texts, Markdown and stored trees from the core's generators, each drawn twice |
| The browser keeps the server's elements, given the same components and package version, even for a tree with tampered nesting, for every element the package draws and every tag whose kind `tagKinds` declares; what an undeclared tag draws is its component's responsibility | Server render then hydration, for every mode, every feature document, the seeded cases, tampered placements and declared tags out of place |
| A tree with a link or checkbox inside a link, or a node object met twice, hydrates without the browser moving anything | Server render then hydration of those tampered trees |
| A deeply nested or very large tree cannot overflow the stack: past its limits it is not drawn, and `onLimit` says which | The guard's depth limit and node budget, and a tree 10,000 deep |

Every decision about what is safe is made by `@canonical/markdown-core`; this
package only draws the guarded tree, with the core's drawing helpers. Its own
components never spread a document's attributes onto an element: each sets
the attributes it uses by name. A component you put in the map receives the
attributes that pass, and is trusted with what it does with them; one that
spreads them onto an element is trusted with whatever a text writes. In
Svelte, such a component can also make hydration throw: Svelte reads
`element.srcset`, which only images have, for a `srcSet` spread onto any
other element.

## Public API

- `Markdown` — render a text through a components map.
- `MarkdownTree` — draw a tree read by `readMarkdown` through a components
  map, guarding it first.
- `defaultComponents` — the design-system elements `Markdown` uses by default.
- `MarkdownProps`, `MarkdownTreeProps` — their props: `components`,
  `idPrefix`, `linkSchemes`, `tagKinds` and `limits` on both; `source` and
  `sanitize` on `Markdown`; `tree` and `onLimit` on `MarkdownTree`.
- `MarkdownComponents` — the shape of a components map.
- `MarkdownElementProps`, `MarkdownElementAttributes` — the props an element
  override receives, and the attributes among them.
- `MarkdownTagProps`, `MarkdownTagComponent` — the props a tag's component
  receives, and the type of a tag's entry in the map.

Reading (`readMarkdown`, the limits and their types) is in
`@canonical/markdown-core`, and `extractHeadings` in its `./draw` entry; they
are not re-exported here.

## How it differs from the React package

- **No MDX.** There is no `./mdx` entry, no provider and no build preset.
- **Children are a snippet.** A tag or element override receives `children`
  as a Svelte snippet, absent when the element is empty, and renders it with
  `{@render children?.()}`.
- **No `node` prop.** Overrides receive attributes and `children` only.
- **Admonition headings and severities are the same**, drawn through the
  Svelte design system's `Announcement`, which writes a space between its
  icon, heading and content.
- **HTML attribute names.** An element override receives `class`, not
  `className`.
- **Inline code is a plain `<code>`.** The Svelte design system has no
  inline-code element yet; the React package draws `InlineCode`.
- **A tag whose entry is `undefined` is not drawn**, rather than drawn as a
  bare element.
