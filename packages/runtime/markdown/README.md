# @canonical/markdown-core

Reads text written by anyone into a plain, sanitised HTML syntax tree that any
framework can draw, with no framework of its own. It holds what every
renderer must agree on: the parsing presets (GitHub-flavoured Markdown and
GitHub-style admonitions), the tags a text may use, heading ids, the
sanitising schema, the limits, and the rules a drawer applies to a tree before
drawing it. `@canonical/markdown-react` draws its trees in React.

## Installation

```bash
bun add @canonical/markdown-core
```

## Reading

```ts
import { readMarkdown } from "@canonical/markdown-core";

const { tree, errors } = readMarkdown(source, { tags: ["Callout", "Icon"] });
```

`tree` is the text's HTML syntax tree (hast) as plain data, with no source
positions: it survives `JSON.stringify` and `JSON.parse`, so it can be read
once, when the text is saved, stored, and drawn later. Reading is
synchronous.

| Option | Default | Effect |
|---|---|---|
| `sanitize` | `true` | Filter the tree against a GitHub-like allow-list. Raw HTML never becomes elements either way: sanitised, it is removed; unsanitised, it is kept as text. Links and image sources with an unsafe protocol are emptied either way. |
| `tags` | none | The tags the text may use: names that start with a capital letter. With none, the text is plain Markdown. |
| `maxLength` | `DEFAULT_MAX_LENGTH`, 64 KiB | A longer text is refused before parsing. |
| `maxDepth` | `DEFAULT_MAX_DEPTH`, 128 | A text nesting deeper is refused before any recursive step. |

`errors` lists `{ line, column, message }`:

- **Problems in tags**: a tag not in `tags`, a lower-case HTML tag, a
  fragment, a brace value or spread, an event-handler, `style`, `ref`, `key`,
  `children` or `dangerouslySetInnerHTML` attribute, or a tag the parser
  cannot read. The text is then read as plain Markdown, where it shows the
  same words and raw HTML never becomes live, and `tree` is that reading.
- **A limit**: the tree is empty, and the one error names the limit.

Tags are read with the tag part of the MDX parser only, with raw HTML off, so
no expression or import can be written. Attributes are quoted strings, or
bare (`true`). A paragraph that holds only tags loses its `<p>`, as in MDX.

The limits do not bound time: some short texts (a few kilobytes of nested
emphasis or link labels) hold the parser for seconds, in plain Markdown as
much as with tags. Read a user's text when it is saved, in a worker a server
can stop after a time limit, and never while answering a request.

## Drawing

A drawer imports from `@canonical/markdown-core/draw`, which has no Markdown
parser in its module graph.

```ts
import { guardTree } from "@canonical/markdown-core/draw";

const safe = guardTree(untrustedTree, { tagNames: Object.keys(components) });
```

`guardTree` rebuilds a tree from what is safe to draw. It keeps text, the
elements Markdown produces and the tags named in `tagNames`; it refuses any
other element or node, event handlers, `style`, values a text could not
write, an `id` or `name` that could shadow a page global, and anything deeper
than `MAX_TREE_DEPTH`; it empties unsafe URLs; and, unless `sanitize` is
`false`, it sanitises the result with the schema `readMarkdown` uses. Every
drawer runs it, so drawers for different frameworks draw the same elements
and attributes, and a stored tree can hold nothing a freshly read one could
not.

## Headings

`extractHeadings(source)` lists a text's headings in order, each with its
`depth`, its `id` (`user-content-` and a slug of its text, the id every
renderer gives it) and its `text`, for a table of contents.

## Presets

`remarkPreset` and `rehypePreset` are the unified plugin lists every renderer
runs: GitHub-flavoured Markdown and admonitions on the Markdown side, heading
ids on the HTML side. They read Markdown; they do not teach a Markdown
serialiser to write GitHub-flavoured Markdown. Use them to build a unified
pipeline that agrees with `readMarkdown` on what a text means; the MDX preset
of `@canonical/markdown-react` does.

## Testing a drawer

`@canonical/markdown-core/testing` exports the corpus every drawer's tests
render: feature documents that use tags, ordinary prose, and hostile
documents, each with the HTML a drawer must produce for it with the corpus
components described in its documentation, and the number of errors
`readMarkdown` reports. Two drawers that pass it draw alike.

## Public API

- `readMarkdown` — read a text into a tree, with its errors.
- `extractHeadings` — list a text's headings with their rendered ids.
- `remarkPreset`, `rehypePreset` — the unified plugins every renderer runs.
- `HEADING_ID_PREFIX` — the prefix every heading id carries.
- `DEFAULT_MAX_LENGTH`, `DEFAULT_MAX_DEPTH` — the default limits.
- `MarkdownTreeData`, `MarkdownError`, `ReadMarkdownOptions`,
  `ReadMarkdownResult`, `Heading`, `HeadingDepth` — their types.

From `@canonical/markdown-core/draw`:

- `guardTree`, `GuardTreeOptions` — rebuild a tree from what is safe to draw.
- `MAX_TREE_DEPTH` — how deep a tree `guardTree` draws.
- `ADMONITION_KINDS`, `isAdmonitionKind`, `AdmonitionKind` — the five
  admonition kinds a drawer's elements present.

From `@canonical/markdown-core/testing`:

- `featureDocuments`, `proseDocuments`, `hostileDocuments`, `CORPUS_TAGS`,
  `CorpusDocument` — the corpus.
- The smaller fixture documents the package's own tests use.
