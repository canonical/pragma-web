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
| `sanitize` | `true` | What becomes of raw HTML in the text, which never becomes elements: sanitised, it is removed; unsanitised, it is kept as text. Everything else is the same either way: only the elements and properties Markdown produces (`ELEMENT_PROPERTIES`), and links and image sources with an unsafe protocol emptied. |
| `tags` | none | The tags the text may use: names that start with a capital letter. With none, the text is plain Markdown. |
| `limits` | `DEFAULT_LIMITS` | Any of `MarkdownLimits` to raise or lower; see "Limits". |

`errors` lists `{ line, column, message }`:

- **Problems in tags**: a tag not in `tags`, a lower-case HTML tag, a
  fragment, a brace value or spread, a tag the parser cannot read, or an
  attribute the rules below refuse. The text is then read as plain
  Markdown, where it shows the same words and raw HTML never becomes live,
  and `tree` is that reading. No attribute is ever emptied or dropped
  without an error.
- **A limit**: the tree is the text as written, in one paragraph of plain
  text, and the one error names the limit, where it was passed.

Tags are read with the tag part of the MDX parser only, with raw HTML off, so
no expression or import can be written. Attributes are quoted strings, or
bare (`true`). A paragraph that holds only tags loses its `<p>`, as in MDX.

### What a tag's attributes may hold

The same rules hold when reading a text (an error, with its line and
column) and when drawing a stored tree (the attribute is dropped):

- **Spelling**: lower camel case (`href`, `iconSet`), or a lower-case
  `data-…` or `aria-…` name.
- **Refused names**, in any case: event handlers (`on…`), `style`,
  `children`, `dangerouslySetInnerHTML`, `key`, `ref`, `srcDoc`, `is`,
  `form` and a button's `form…` overrides (`formAction`, `formEncType`,
  `formMethod`, `formNoValidate`, `formTarget`), `httpEquiv`,
  `contentEditable`, `innerHTML`, `outerHTML`, `innerText`, `outerText`,
  `textContent`; and, spelled exactly, every name an object inherits
  (`hasOwnProperty`, `toString`, `constructor`, `__proto__`, …). Each one
  changes what the page around the element does; the list is not meant to
  name every risky attribute, which is what the value rules are for.
- **`id` and `name`** must contain a hyphen, so they cannot shadow a
  global.
- **Any value**, whatever the name, must not start with `javascript:`,
  `vbscript:`, `data:`, `blob:` or `file:`, once controls and whitespace are
  stripped the way a browser strips a URL. A component may pass any prop on
  as a URL (`to`, `url`, `destination`), so this does not depend on names.
- **URL attributes**: the attributes HTML defines as URLs (`href`, `src`,
  `cite`, `action`, `data`, `ping`, `poster`, …, without `icon`, which is a
  URL only on `<menuitem>`), `background`, `longdesc`, and any name
  containing `href`, `src`, `action` or `base` (`imageSrc`, `xmlBase`) must
  hold relative URLs or `http`, `https`, `irc`, `ircs`, `mailto` or `xmpp`
  ones; every candidate of a `srcSet` and every URL of a `ping` is checked.
  A protocol-relative URL (`//host/a`) is kept, as a Markdown link keeps it.

So `<Icon icon="mdi:home" />` and `data-time="time: 3pm"` are kept, and
`title="Data: the basics"` or `actionLabel="Save: now"` are errors.

The package checks names and values as above. A component decides what it
does with each prop it receives; one that spreads unknown props onto an
element is trusted with whatever passes.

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
| `maxLength` | 65,536 characters (64 KiB) | any longer text |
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
is refused. Fenced code and inline code are not counted. The scan runs in
linear time.

The scan is a best-effort first line, not a bound: it refuses the slow
structures known so far, and slow texts it does not catch are known. The
guarantee is a time limit: a server reads a user's text when it is saved, in
a worker or process it stops after a time limit, and never while answering a
request. A client-only application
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

`guardTree` rebuilds a tree from what is safe to draw, and needs no
framework to make it so: what it returns can be written into a page as it
is. A stored tree may hold only what the reader produces:

- **Elements**: text, the elements Markdown produces, and the tags named in
  `tagNames`. Any other element (`script`, `iframe`, a tag with no
  component) is refused with its content; raw HTML, comments and any other
  node, and anything deeper than `MAX_TREE_DEPTH`, are refused.
- **Properties of an HTML element**: only those `ELEMENT_PROPERTIES` lists
  for its tag, with the values the reader gives them (a checkbox's `type`,
  `checked` and `disabled`; a cell's `align` as `left`, `center` or
  `right`; a code block's `language-…` class; `user-content-` ids); unsafe
  URLs are emptied. Every other property is dropped.
- **Attributes of a tag**: the rules of "What a tag's attributes may hold";
  a refused attribute is dropped.
- **Placement**: what sits inside each element follows `ELEMENT_CONTENT`,
  the placements the reader produces, so a browser never moves the markup
  and hydration keeps the server's HTML. A known element out of place (a
  paragraph in a paragraph, a link in a link, a row outside a table) is
  unwrapped and its content kept; text where only the parts of a list or
  table may sit is dropped. A tag sits wherever text may, and its content is
  checked as if it were not there: only its component knows what it draws,
  so a tag used in a line of text must draw phrasing content.

Every tree `readMarkdown` returns, sanitised or not, comes back unchanged.
Every drawer runs it, so drawers for different frameworks draw the same
elements and attributes. `./draw` also exports the drawing rules a drawer
must share: `toAttributeName` for spelling a property as an attribute, and
`filterDrawnChildren` for the whitespace a table section leaves undrawn.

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
render: feature documents that use tags, plain Markdown documents, ordinary
prose and hostile documents, each with the HTML a drawer must produce for
it with the corpus components described in its documentation and the
number of errors `readMarkdown` reports; and hostile stored trees, each
with the tree `guardTree` returns and the HTML drawn from it. Two drawers
that pass it draw alike. It also exports a seeded generator of texts and
trees whose attribute names come from a pool of hazardous names, for
checking that reading and drawing never throw.

## Public API

- `readMarkdown` — read a text into a tree, with its errors.
- `extractHeadings` — list a text's headings with their rendered ids.
- `remarkPreset`, `rehypePreset` — the unified plugins every renderer runs.
- `HEADING_ID_PREFIX` — the prefix every heading id carries.
- `DEFAULT_LIMITS`, `MarkdownLimits` — the default limits, and their type.
- `MarkdownTreeData`, `MarkdownError`, `ReadMarkdownOptions`,
  `ReadMarkdownResult`, `Heading`, `HeadingDepth` — their types.

From `@canonical/markdown-core/draw`:

- `guardTree`, `GuardTreeOptions` — rebuild a tree from what is safe to
  draw; the one call a drawer must make.
- `MAX_TREE_DEPTH` — how deep a tree `guardTree` draws.
- `KNOWN_ELEMENTS`, `VOID_ELEMENTS` — the elements a tree may hold, and
  those a drawer gives no children.
- `ELEMENT_PROPERTIES`, `ELEMENT_CONTENT`, `ElementProperties`,
  `PropertyRule`, `AllowedValue`, `ContentRule` — what each element may
  carry and hold, for a drawer that sets each property by name.
- `isTagName` — whether a name is a tag, drawn by a component.
- `toAttributeName` — the HTML attribute a property is drawn as.
- `filterDrawnChildren` — the children a drawer draws, without the
  whitespace a table section cannot hold.
- `ADMONITION_KINDS`, `isAdmonitionKind`, `AdmonitionKind` — the five
  admonition kinds a drawer's elements present.

From `@canonical/markdown-core/testing`:

- `featureDocuments`, `markdownDocuments`, `proseDocuments`,
  `hostileDocuments`, `CORPUS_TAGS`, `CorpusDocument` — the documents, with
  their expected HTML and error counts.
- `hostileTrees`, `CorpusTree` — stored trees, with their guarded trees and
  expected HTML.
- `createRandom`, `generateText`, `generateTree`, `FUZZ_TAGS`,
  `FUZZ_ATTRIBUTE_NAMES`, `FUZZ_ATTRIBUTE_VALUES`, `Random` — seeded random
  inputs for checking that nothing throws.
- The smaller fixture documents the package's own tests use.
