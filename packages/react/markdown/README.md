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

Back up your **data** first. <Icon icon="warning" />

</Callout>
```

- Attributes are quoted strings, or bare (`<Icon spin />` passes `true`). A
  tag's component receives them as props, with `children` and `node`
  (`MarkdownTagProps`).
- An attribute name must be spelled in lower camel case (`href`, `iconSet`)
  or as a lower-case `data-…` or `aria-…` name; `HREF` or `Href` is an
  error. Names that change what the page around the element does are
  refused, in any case: event handlers (`on…`), `style`, `ref`, `key`,
  `children`, `dangerouslySetInnerHTML`, `srcDoc`, `is`, `form` and
  `formAction`-style overrides, `httpEquiv`, `contentEditable`,
  `innerHTML`, `outerHTML`, `innerText`, `outerText`, `textContent`,
  `autoFocus`, `suppressHydrationWarning`,
  `suppressContentEditableWarning`, and every name an object inherits (`hasOwnProperty`, `constructor`, …). An
  `id` or `name` must contain a hyphen (`id="intro-note"`), so it cannot
  shadow a page global; an icon name goes in another attribute
  (`<Icon icon="check" />`).
- No value may start with `javascript:`, `vbscript:`, `data:`, `blob:` or
  `file:`, whatever the attribute's name (`to`, `url`, …), once controls
  and whitespace are stripped as a browser strips a URL. An attribute that
  may hold a URL (the HTML URL attributes, and any name containing `href`,
  `src`, `action` or `base`) must hold relative URLs or `http`, `https`,
  `irc`, `ircs`, `mailto` or `xmpp` ones, every candidate of a `srcSet`
  included. `icon="mdi:home"` is kept; `title="Data: the basics"` is an
  error. The full rules are in `@canonical/markdown-core`.
- The package checks names and values. A component decides what it does
  with each prop: name the props it uses and pass each one on by name, as
  this package's own components do. A component that spreads unknown props
  onto an element is trusted with whatever passes: `srcSet`, `value`,
  `defaultValue` and `defaultChecked` all pass, and on an `<img>` or an
  `<input>` each one changes what the element loads or holds.
- Only capitalised names are tags. A lower-case tag (`<kbd>`,
  `<img src="x">`), a tag that is not on the list, a brace value
  (`size={2}`), a spread, or a tag left open is an error. Raw HTML the tag
  syntax cannot read (a comment, `<img src=x>` with an unquoted value)
  stays raw HTML: removed, or shown as text, with no error.
- A text with any error renders as plain Markdown, where raw HTML never
  becomes live and the same words show. `Markdown` falls back silently;
  `readMarkdown` from `@canonical/markdown-core` returns the errors, with a
  line and column each, for showing to the author when the text is saved.
- A paragraph that holds only tags loses its `<p>`, as in MDX, so a block
  component is not drawn inside a paragraph. A tag in a line of text stays in
  its paragraph. Declare what each tag draws in `tagKinds`, beside
  `components`: `block` (a callout: placed and filled as a quote is, never
  in a line of text), `inline` (an icon or a badge: placed and filled as
  emphasis is) or `interactive` (a link or a button: placed as a link is,
  never inside a link or another interactive tag). A tag out of place for
  its kind is an error when reading, so the text renders as plain
  Markdown, and is unwrapped, its content kept, when drawing a stored
  tree. A kind that does not exist throws. An undeclared tag sits wherever text may, and its component
  must then draw what may sit there: phrasing content with no link or
  control in a line, or the browser repairs the HTML and React discards the
  server's markup.

  ```tsx
  <Markdown
    source={source}
    components={{ ...defaultComponents, Callout, Link }}
    tagKinds={{ Callout: "block", Link: "interactive" }}
  />
  ```

## Reading and drawing

`Markdown` is two steps. `readMarkdown`, from `@canonical/markdown-core`,
reads a text into its HTML syntax tree, as plain data and without React;
`MarkdownTree` draws such a tree, with no Markdown parser in its bundle.

```tsx
import { readMarkdown } from "@canonical/markdown-core";
import { MarkdownTree } from "@canonical/markdown-react";

// When the text is saved: read it once, show the errors, store the tree.
const { tree, errors } = readMarkdown(source, { tags: components });
const stored = JSON.stringify(tree);

// When the page renders: draw the stored tree.
<MarkdownTree tree={JSON.parse(stored)} components={components} />;
```

Reading costs about 57 KB gzipped (140 KB minified, React external), of
which about 16 KB is the table of HTML named entities CommonMark requires;
`Markdown` costs about 59 KB. A page that only draws stored trees with
`MarkdownTree` loads 4 KB.

`MarkdownTree` trusts neither the tree nor where it was stored. Give it
the `limits` the tree was read with: a tree deeper or larger than a text
within them could make, or one that holds a node object twice, is not
drawn at all, never drawn cut short, and `onLimit` is called with the
limit met. It is called while rendering, on the server too: record or log
what it reports, do not set state. `Markdown` takes the same
`limits`, and draws a text past one as written, in one paragraph of plain
text. Before
drawing, it runs `guardTree` from `@canonical/markdown-core/draw`, so a
stored tree may hold only what the reader produces: text; the elements
Markdown produces, each with only the properties and values the reader
gives it (`ELEMENT_PROPERTIES`), placed only where the reader places them
(`ELEMENT_CONTENT`); and the tags `components` has a component for, with
the attributes a text may write. Anything else is dropped, an element out
of place is unwrapped, and an unsafe URL is removed (a link keeps its
text, as an anchor with no `href`). A tag with no component, an entry
whose value is `undefined` included, is dropped, not drawn as a bare
element, and a text that uses it reads it as an unknown tag. It sets each property on an
element by name, never spreads the tree's properties and never builds a
style; a cell's alignment is its `align` attribute. The rules are the same
for every tree, however it was read, so `MarkdownTree` takes no `sanitize`
prop.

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

An override receives the props of the element it replaces that the reader
produces, plus `node`, the syntax-tree element being rendered. Take the
props it uses by name and pass each one on by name; never spread the rest
onto an element.

```tsx
import type { MarkdownElementProps } from "@canonical/markdown-react";

function RouterLink({ href, title, children }: MarkdownElementProps<"a">) {
  return (
    <Link to={href ?? ""} title={title}>
      {children}
    </Link>
  );
}
```

Declare the map at module scope, so it is the same object on every render.

## Headings

Every heading gets an `id` slugged from its text and prefixed with
`user-content-`: `# Hello world` renders `<h1 id="user-content-hello-world">`,
and a second heading with the same text gets `user-content-hello-world-1`.

The prefix keeps the document's ids apart from the page's own, and from
global names a page's scripts rely on. Two documents on one page would
still share ids (`footnote-label`, `user-content-fn-1`, a heading's): give
each `Markdown` its own `idPrefix` (`useId()` gives one), which every id it
draws and every reference to one starts with, and give a `MarkdownTree` the
prefix its tree was read with. It is the prefix GitHub uses and the
one GFM footnote ids carry. Headings get their ids after sanitising, so a
heading's id, like a footnote's, is the same with or without sanitising.

`extractHeadings`, from `@canonical/markdown-core`, lists the headings of
a tree with those ids, for a table of contents. It reads the tree rather
than the text, so it lists the headings of the text as it was read, with
whatever options, and of a stored tree, with no parser:

```tsx
import type { MarkdownTreeData } from "@canonical/markdown-core";
import { extractHeadings } from "@canonical/markdown-core/draw";

function TableOfContents({ tree }: { tree: MarkdownTreeData }) {
  return (
    <ul>
      {extractHeadings(tree).map(({ id, depth, text }) => (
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

## Links to things of your own

A link's URL keeps only the six safe schemes. To let a text link to
things of your own with a scheme of yours, list it in `linkSchemes`: a
Markdown link (`[Button](ds:Button)`, a reference link, or `<ds:Button>`)
keeps such an `href` exactly as written, and the `a` override receives it
by name. Images, tags and literal autolinks never take these schemes, and
listing `javascript`, `vbscript`, `data`, `blob` or `file` throws. Give a
`MarkdownTree` the same list as the reading its tree came from.

```tsx
function Mention({ href, title, children }: MarkdownElementProps<"a">) {
  return href?.startsWith("ds:") ? (
    <Chip title={title}>{children}</Chip>
  ) : (
    <a href={href} title={title}>
      {children}
    </a>
  );
}

<Markdown
  source="Use a [Button](ds:Button) for the main action."
  components={{ ...defaultComponents, a: Mention }}
  linkSchemes={["ds"]}
/>;
```

## Sanitising

`Markdown`'s `sanitize` defaults to `true`. It decides one thing: what
becomes of raw HTML in the source, which never becomes live markup either
way. Sanitised, it is removed; with `sanitize={false}`, it is shown as
literal text. Everything else is the same either way: only the elements and
properties Markdown produces are drawn, as described in "Reading and
drawing".

Links and image sources are guarded whatever `sanitize` says: a URL is kept
when it is relative or uses `http`, `https`, `irc`, `ircs`, `mailto` or
`xmpp`, the protocols the allow-list accepts, and is removed otherwise, so a
`javascript:`, `vbscript:` or `data:` URL never reaches the page. A
protocol-relative URL (`//host/a`) is kept, as Markdown keeps it in a link:
it uses the page's own protocol.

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
| `[!TIP]`         | `Announcement`, `information`, "Tip"        |
| `[!IMPORTANT]`   | `Announcement`, `information`, "Important"  |
| `[!WARNING]`     | `Announcement`, `warning`, "Warning"        |
| `[!CAUTION]`     | `Announcement`, `error`, "Caution"          |

The headings are English. To translate them, override `blockquote`: the
blockquote of an admonition carries its kind as `data-admonition`.

## MDX

MDX pages render through the same components map as `Markdown`. MDX has a
parser of its own (micromark); the preset runs it with `remark-gfm`, this
package's admonitions plugin and `rehype-slug` with the `user-content-`
prefix, so a page's elements and heading ids are those `Markdown` draws for
the same text, but for the differences below. Using MDX is an addition to
the consumer's build contract, in three parts.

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

   The preset needs `vite`, `@mdx-js/rollup`, `remark-gfm` and
   `rehype-slug` installed, all optional peer dependencies
   (`bun add -d vite @mdx-js/rollup remark-gfm rehype-slug`), so an
   application that never compiles MDX installs none of them. It runs only
   in the build: never import `@canonical/markdown-react/mdx/vite` from
   application code. It compiles `.mdx` files only; `.md` imports, `?raw`
   ones included, are left alone.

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

A text valid in every mode draws the same as an MDX page as through
`Markdown`: every corpus document both accept does. MDX is not Markdown,
though. The parity test draws each of the 652 CommonMark examples and the
corpus documents (775 texts) three ways, through `Markdown`, compiled as
plain Markdown (MDX's `md` format, on micromark) and compiled as MDX, and
names the cause of each difference where the drawings differ: between the
first two, it is how the text is read; between the last two, the MDX
language. 540 draw the same, MDX refuses 109, and the other 126 differ:

| Cause | Where it shows | Texts | Example |
|---|---|---|---|
| Indentation: MDX has no indented code, and four columns mean nothing to it | MDX language | 49 | `    code` after a blank line draws code through `Markdown`, a paragraph in MDX |
| Raw HTML: `Markdown` removes it (or shows it as text); MDX reads a lower-case tag as JSX and draws it | MDX language | 34 | `<kbd>x</kbd>` |
| A tag `Markdown` refuses (a refused attribute, a brace value), so it reads the text as plain Markdown; MDX draws the component with it | reading | 31 | `<Link href="javascript:alert(1)">x</Link>` |
| Unsafe URLs: `Markdown` removes a link's or an image's URL; MDX, trusted, keeps it | reading | 8 | `[x](javascript:alert(1))` |
| Braces, `import` and `export`: MDX runs them as JavaScript; `Markdown` shows them as text | MDX language | 4 | `{1, 2, 3}` draws `3` in MDX |
| The parsers: every class of the core README's "Differences from the previous reader" also separates MDX, which reads with micromark, from `Markdown`, attributes other than URLs included | reading | none in the corpus | `-`, two blank lines, `-` |

MDX also refuses what is not valid MDX, which `Markdown` reads: a `<`
before a digit or a space, autolinks in angle brackets, HTML comments.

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
- **Read when the text is saved.** Reading takes time about linear in the
  length of the text on every family of slow text measured, 64 KiB in well
  under a second, with no scan before parsing (see "Limits and time" in
  `@canonical/markdown-core`); `readMarkdown` refuses a text over 64 KiB, or
  nesting deeper than 128 levels. That is a measurement, not a proof: read a
  user's text when it is saved, or in a worker that can be stopped, rather
  than while answering every request.
- **What a refused text shows.** `Markdown` draws a text refused for a limit
  as written, in one paragraph of plain text. `readMarkdown` returns the
  error, with its line and column, for the author.

## In a client-only application

With no server, the browser reads. Two measured habits keep the page
responsive:

- **Load the reader lazily**, with `import()` after the page's shell has
  rendered, so it is not on the critical path. On a throttled connection
  this showed text sooner than loading it eagerly.
- **Read long texts in a Web Worker you can stop.** Post the text to a
  worker that calls `readMarkdown`, post the tree back, and draw it with
  `MarkdownTree`; terminate the worker after a time limit, and start a new
  one for the next text. The reader needs no DOM, so the worker is built
  like any other module, with no special export condition.

Read on both sides with this package. A different Markdown parser in the
browser than on the server disagrees on some markup in practice, and React
then discards the server's HTML.

## Guarantees

For any text, with tags or without, sanitised or not, on the server and after
hydration, and for any stored tree drawn by `MarkdownTree`:

| Guarantee | Proved by |
|---|---|
| No script, frame, object, form, style element, `style` attribute or event handler (in any case) reaches the DOM | Hostile corpus and hostile stored trees after hydration, with a component that spreads every prop (`hydration.test.tsx`); tampered trees (`MarkdownTree.test.tsx`) |
| No executable URL: every attribute that may hold one, in any case, is relative or uses `http`, `https`, `irc`, `ircs`, `mailto` or `xmpp`, every `srcSet` candidate included; no tag value starts with `javascript:`, `vbscript:`, `data:`, `blob:` or `file:` | The same; `findTagAttributeProblem`, `readMarkdown` and `guardTree` tests in the core |
| No attribute that changes what the page around it does (`srcDoc`, `is`, `form` and `formAction`-style overrides, `httpEquiv`, `contentEditable`, `innerHTML` and the other content properties) is passed to a tag | Hostile corpus `H45`–`H56` and trees `S01`–`S18`, read and drawn |
| Raw HTML never becomes live; only the elements Markdown produces and the tags with a component are drawn | Hostile corpus after hydration |
| A stored tree may hold only what the reader produces: those elements, each with the properties and values the reader gives it (`ELEMENT_PROPERTIES`), placed where the reader places them (`ELEMENT_CONTENT`), and tags with the attributes a text may write | Every reader tree passes the guard unchanged over the CommonMark examples and the corpus (`readerTrees.test.ts`); each hostile tree guards to its corpus result (`hostileTrees.test.ts`) |
| No `id` or `name` without a hyphen, which could shadow a page global, is drawn from a text or a stored tree | Hostile corpus `H28`, `H39`; tree `S13` |
| No text or JSON tree can make reading or drawing throw (a getter or a proxy in a tree built in code can), whatever its attribute names (every name an object inherits, React's own props) | Seeded random texts and trees, read and guarded in the core and drawn in a server render, a client render and hydration (`attributeNames.test.tsx`) |
| The browser keeps the server's HTML, given the same components and package version, even for a tree with tampered nesting, for every element the package draws and every tag whose kind `tagKinds` declares; what an undeclared tag draws is its component's responsibility | Server render then hydration, for every mode and for tampered placements (`hydration.test.tsx`) |
| No text makes reading or drawing throw, and every tree read passes the guard unchanged, whatever its Markdown | 8,000 seeded random texts of Markdown pieces, read with and without tags, sanitised or not (`markdownFuzz.test.ts` in the core) |
| A deeply nested text or tree cannot overflow the stack | `maxDepth` on reading (markdown-it's nesting limit, then the tree's depth) and `MAX_TREE_DEPTH` on drawing; walks without recursion (`readMarkdown.test.ts`, `guardTree.test.ts`) |
| Reading takes time about linear in the text, on every slow family measured: lazy lines, fences, emphasis and link bombs, list and task items, hard breaks, table rows, footnotes, CRLF, tags | Each family read at 64 KiB in bounded time, and its growth from 16 to 128 KiB measured against a quadratic routine (`readingTime.test.ts` in the core) |

These hold for what the package draws. Its own components take each prop
by name and never spread a document's attributes onto an element. A
component you put in the map receives the attributes that pass and decides
what it does with them; one that spreads them onto an element is trusted
with them.

## Public API

- `Markdown` — render a text through a components map.
- `MarkdownTree` — draw a tree read by `readMarkdown` through a components
  map, guarding it first.
- `defaultComponents` — the design-system elements `Markdown` uses by default.
- `MarkdownProps`, `MarkdownTreeProps` — their props.
- `MarkdownComponents` — the shape of a components map.
- `MarkdownElementProps` — the props an element override receives for its
  tag.
- `MarkdownTagProps`, `MarkdownTagComponent` — the props a tag's component
  receives, and the type of a tag's entry in the map.

From `@canonical/markdown-react/mdx`:

- `MdxProvider` — set the components map compiled MDX pages render through.
- `MdxProviderProps` — the props of `MdxProvider`.
- `useMDXComponents` — the hook compiled MDX pages call to read that map;
  application code does not need it.

From `@canonical/markdown-react/mdx/vite`:

- `createMdxVitePreset` — create the Vite plugin that compiles `.mdx` files.

Reading (`readMarkdown`, `extractHeadings`, the limits and their types) is
in `@canonical/markdown-core`, and is not re-exported here: one
import path per capability, as with `@canonical/router-core` and
`@canonical/router-react`.
