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
| `limits` | `DEFAULT_LIMITS` | Any of `MarkdownLimits` to raise or lower; see "Limits". |

`errors` lists `{ line, column, message }`:

- **Problems in tags**: a tag not in `tags`, a lower-case HTML tag, a
  fragment, a brace value or spread, an event-handler, `style`, `ref`, `key`,
  `children` or `dangerouslySetInnerHTML` attribute, or a tag the parser
  cannot read. The text is then read as plain Markdown, where it shows the
  same words and raw HTML never becomes live, and `tree` is that reading.
- **A limit**: the tree is the text as written, in one paragraph of plain
  text, and the one error names the limit, where it was passed.

Tags are read with the tag part of the MDX parser only, with raw HTML off, so
no expression or import can be written. Attributes are quoted strings, or
bare (`true`). A paragraph that holds only tags loses its `<p>`, as in MDX.

## Limits

Some structures make the Markdown parser take time that grows faster than
the text: a few kilobytes of them hold it for seconds, in plain Markdown as
much as with tags. The time is spent in the parser's tokeniser and in two
GFM extensions; no published version fixes it, and none of these constructs
can be switched off without changing GitHub-flavoured Markdown. So before
parsing, `readMarkdown` scans the text in linear time and refuses the known
slow structures, and after parsing it refuses a text that nests too deep for
the recursive steps that follow.

| Limit | Default | Stops |
|---|---|---|
| `maxLength` | 262,144 characters (256 KiB) | any longer text |
| `maxDelimiterRun` | 16 | a run of `*`, `_` or `~` longer than that inside a paragraph (nested emphasis) |
| `maxEmphasisRuns` | 256 per paragraph | long chains of emphasis |
| `maxBracketDepth` | 16 | links and images nested deeper |
| `maxQuoteDepth` | 16 | quotes nested deeper on one line |
| `maxListDepth` | 16 | lists nested deeper on one line |
| `maxTagDepth` | 32 | tags nested deeper, when tags are allowed |
| `maxFootnotes` | 500 | more footnote references |
| `maxSetextHeadings` | 64 | more underlined headings (`#` headings are not limited) |
| `maxBlockquotes` | 64 | more separate blockquotes |
| `maxDepth` | 128 | a parsed text nesting deeper |

The structural bounds leave 3 to 16 times the room 60 real READMEs and
changelogs needed; none of them, no CommonMark example and no corpus document
is refused. Fenced code and inline code are not counted. Measured: a text up
to 64 KiB either reads in at most about twice the time of an ordinary 64 KiB
text, or is refused in a few milliseconds; the scan takes about 2 ms for
256 KiB.

The scan covers known patterns; it is not a proof that no other slow input
exists. A server should still read a user's text when it is saved, under a
time limit, and never while answering a request. A client-only application
should read in a Web Worker it can stop; build that worker with the `worker`
export condition, or the HTML entity decoder throws `document is not
defined` (see `@canonical/markdown-react`).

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
- `DEFAULT_LIMITS`, `MarkdownLimits` — the default limits, and their type.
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
