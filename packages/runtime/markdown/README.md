# @canonical/markdown-core

Reads text written by anyone into a plain, sanitised HTML syntax tree that any
framework can draw, with no framework of its own. It holds what every
renderer must agree on: how a text is read (GitHub-flavoured Markdown and
GitHub-style admonitions), the tags a text may use, heading ids, the limits,
and the rules a drawer applies to a tree before drawing it.
`@canonical/markdown-react` draws its trees in React.

The reader is [markdown-it](https://github.com/markdown-it/markdown-it) for
CommonMark, tables and strikethrough, with the rest of GitHub-flavoured
Markdown written here: task lists, footnotes, autolink literals,
admonitions, heading ids, URL rules and tags. It installs two dependencies
(`markdown-it` and `github-slugger`), eight packages in all, and reads in
time that grows about linearly with the text.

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
| `sanitize` | `true` | What becomes of raw HTML in the text, which never becomes elements: sanitised, it is removed; unsanitised, it is kept as text. Sanitised, a link or image whose protocol is not one of the six allowed spelled in lower case (`HTTPS:`) also loses its URL. Everything else is the same either way: only the elements and properties Markdown produces (`ELEMENT_PROPERTIES`), and links and image sources with an unsafe protocol lose their URL: the property is removed, never left empty, and a link stays an anchor with its text. |
| `tags` | none | The tags the text may use: names that start with a capital letter, as a list or as a drawer's components map, whose entries with no component (`undefined` or `null`) are unknown tags, as a drawer refuses them. With none, the text is plain Markdown. |
| `limits` | `DEFAULT_LIMITS` | Any of `MarkdownLimits` to raise or lower; see "Limits and time". |
| `linkSchemes` | none | Extra schemes a Markdown link may use (`["ds"]` for `[Button](ds:Button)`), in any case, kept on its `href` as written: links, reference links and `<ds:Button>` only, never images, tags or literal autolinks. A name that is not a scheme's, or `javascript`, `vbscript`, `data`, `blob` or `file`, throws a `TypeError`. Pass the same list to `guardTree`. |
| `idPrefix` | none | What every id in the tree starts with, and every reference to one (a footnote's link and `aria-describedby`): with `"intro-"`, `# Hello` gets `intro-user-content-hello` and the footnotes heading `intro-footnote-label`. Give each text drawn on one page its own, so their ids never collide, and pass the same prefix to `guardTree`. |

`errors` lists `{ line, column, message }`:

- **Problems in tags**: a tag not in `tags`, a lower-case HTML tag, a
  fragment, a brace value or spread, a tag left open or closed out of
  order, or an attribute the rules below refuse. The text is then read as
  plain Markdown, where it shows the same words and raw HTML never becomes
  live, and `tree` is that reading. No attribute is ever emptied or dropped
  without an error.
- **A limit**: the tree is the text as written, in one paragraph of plain
  text, and the one error names the limit, where it was passed.

Tags are read as MDX writes them, with nothing else of MDX, so no expression
or import can be written: a name that starts with a capital letter, with
`.` or `:` members; attributes that are quoted strings, or bare (`true`);
self-closing (`<Icon />`) or paired (`<Callout>…</Callout>`), nested, with
Markdown inside, across lines. A line that holds only tags is read as
blocks, so a paired tag can hold paragraphs; a tag in a line of text stays
in it. A paragraph that holds only tags loses its `<p>`, as in MDX.
Anything that reads as a tag is one, so `<div>` is a lower-case tag, which
is an error; raw HTML the tag syntax cannot read (a comment, `<img src=x>`
with an unquoted value) stays raw HTML, removed or shown as text, with no
error. The tag syntax is the package's own, not MDX's parser: a text MDX
refuses for a stray `<` (`a <= b`, `<3`, `<https://…>`) reads here as the
same Markdown, with no error.

### What is GitHub-flavoured Markdown here

| Feature | Read by | Notes |
|---|---|---|
| CommonMark 0.31.2 | markdown-it | All 652 examples read to the trees the previous micromark reader gave, but one: see "Differences" |
| Tables, `~~strikethrough~~` | markdown-it | Single-tilde strikethrough (`~a~`) is **not** supported, and stays text; a run of three or more tildes is text, as GFM says |
| Task list items | this package | `[ ]`, `[x]` or `[X]` at the start of an item's first paragraph |
| Footnotes | this package | GFM's syntax and markup: ids, back references, the `footnotes` section; linear in the number of notes |
| Autolink literals | this package | `www.`, `http(s)://` and e-mail addresses, to the GFM specification, including its trail and parenthesis rules |
| Admonitions | this package | `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]` alone on the first line |
| Raw HTML | markdown-it finds it | Never an element: removed when sanitising, shown as text otherwise |

### Differences from the previous reader

The trees are those the previous reader (micromark, mdast and the GFM
extensions) gave on all 652 CommonMark examples, the corpus, the fixtures,
both READMEs and 1,093 of 1,098 READMEs and changelogs of installed
packages; the identity test keeps that reader, as a development dependency
only, to prove it. What differs:

| Input | Previous reader | This reader |
|---|---|---|
| `<Callout title={(x = 1)}>` alone on a line, without tags | an HTML block, hidden | text, as the CommonMark reference implementation reads it (no valid HTML attribute) |
| `~one~` | struck through | text |
| `www.a.example/?q=a&amp;b` (a character reference in a bare URL) | link text `…&amp;b` | link text `…&b` |
| CRLF line endings | kept in text and code | read as LF, which draws the same |
| Ordered items inside a quote with nested bullets (two READMEs of a wider sample) | tight | loose, as the CommonMark reference implementation reads them |
| A text with tags and a stray `<` (`<3`, `a <= b`, an HTML comment) | an error, and plain Markdown | read with its tags, no error |
| Error messages for tags | micromark's, at its position | the package's own, at the tag or attribute; the same line and column on 88 of 112 corpus texts both refuse |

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
  `textContent`, `autoFocus`, `suppressHydrationWarning`,
  `suppressContentEditableWarning`; and, spelled exactly, every name an object inherits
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
element is trusted with whatever passes: `srcSet`, `value`, `defaultValue`
and `defaultChecked` all pass, and on an `<img>` or an `<input>` each one
changes what the element loads or holds.

## Limits and time

| Limit | Default | Stops |
|---|---|---|
| `maxLength` | 65,536 characters (64 KiB) | any longer text, before it is parsed |
| `maxDepth` | 128 | a tree nesting deeper than that, in elements |

markdown-it stops nesting one level past `maxDepth` (its `maxNesting`), so
any text it would cut short is one the reader refuses; emphasis and tags,
which markdown-it does not count, are counted as the tree is built. Every
step that walks the tree does so without recursion, or within these
bounds, so no text can overflow the stack. 60 real READMEs and changelogs
nest at most 12 levels.

There is no scan before parsing. Every family of slow text measured reads
64 KiB in well under a second, in time that grows about linearly: lazy
continuation lines in quotes and lists, fences and emphasis bombs,
emphasis and link-label runs, repeated list items and task items, hard
breaks, table rows, footnotes, CRLF headings, unclosed tags, braces and
quotes, and autolink bait (`readingTime.test.ts` measures each one's growth
against a quadratic routine). That is a measurement, not a proof: read a
user's text when it is saved, or in a worker that can be stopped, rather
than on every request. The reader needs no DOM, so a Web Worker built with
the plain `browser` condition reads entities, tags and footnotes as a
server does.

## Drawing

A drawer imports from `@canonical/markdown-core/draw`, which has no Markdown
parser in its module graph.

```ts
import { guardTree } from "@canonical/markdown-core/draw";

const safe = guardTree(untrustedTree, { tagNames: components });
```

`guardTree` rebuilds a tree from what is safe to draw, and needs no
framework to make it so: what it returns can be written into a page as it
is. A stored tree may hold only what the reader produces:

- **Elements**: text, the elements Markdown produces, and the tags named in
  `tagNames`, a list of names or the components map itself, whose entries
  with no component (`undefined` or `null`) name no tag. Any other element
  (`script`, `iframe`, a tag with no component) is refused with its content; raw HTML, comments and any other
  node, and anything deeper than `MAX_TREE_DEPTH`, are refused.
- **Link schemes**: a link's `href` that uses one of the `linkSchemes`
  the guard is given, those the tree was read with, is kept as written;
  any other property with such a URL is removed.
- **Ids**: an id, or a reference to one, must start with the `idPrefix`
  the guard is given, the one the tree was read with (none by default),
  and is checked without it.
- **Properties of an HTML element**: only those `ELEMENT_PROPERTIES` lists
  for its tag, with the values the reader gives them (a checkbox's `type`,
  `checked` and `disabled`; a cell's `align` as `left`, `center` or
  `right`; a code block's `language-…` class; `user-content-` ids); unsafe
  URLs are removed. Every other property is dropped. An `input` is drawn
  only as a disabled checkbox, as the reader draws a task item's; any other
  (a text box, a checkbox a reader can tick) is dropped.
- **Attributes of a tag**: the rules of "What a tag's attributes may hold";
  a refused attribute is dropped.
- **Placement**: what sits inside each element follows `ELEMENT_CONTENT`,
  the placements the reader produces, and `ELEMENT_EXCLUSIONS`, what may
  not sit anywhere below an element (a link or a checkbox below a link,
  through emphasis or a tag), so a browser never moves the markup and
  hydration keeps the server's HTML. A known element out of place (a
  paragraph in a paragraph, a link in a link, a row outside a table) is
  unwrapped and its content kept; text where only the parts of a list or
  table may sit is dropped. A tag sits wherever text may, and its content is
  checked as if it were not there: only its component knows what it draws,
  so a tag used in a line of text must draw phrasing content, and one used
  in a link's text no link or control.
- **Size**: a node object met twice (a tree whose nodes are shared, as
  `structuredClone` keeps them) is refused the second time, and so is every
  node past `MAX_TREE_NODES` (262,144, four for each character of the
  longest text read by default; the densest text measured makes three), so
  guarding takes time linear in the tree.

Every tree `readMarkdown` returns, sanitised or not, comes back unchanged:
over the CommonMark examples, the corpus and 8,000 seeded random texts.
Every drawer runs it, so drawers for different frameworks draw the same
elements and attributes. `./draw` also exports the drawing rules a drawer
must share: `toAttributeName` for spelling a property as an attribute, and
`filterDrawnChildren` for the whitespace a table section leaves undrawn.

## Headings

`extractHeadings(tree)` lists the headings of a tree `readMarkdown`
returned, in order, each with its `depth`, its `id` (`user-content-` and a
slug of its text, the id every renderer gives it) and its `text`, for a
table of contents. It reads the tree, not the text, so it follows the
options the text was read with, and it needs no parser: `./draw` exports it
too, for the headings of a stored tree.

## Dependencies

| | Direct | Installed with them |
|---|---|---|
| This package | `markdown-it`, `github-slugger` | 8: `markdown-it` brings `entities`, `linkify-it`, `mdurl`, `punycode.js`, `uc.micro` and `argparse` (its command line only) |

The tree's types (`MarkdownRoot` and the rest) are declared here, a subset
of hast, so no `@types` package is installed. Heading slugs come from
`github-slugger`, the package GitHub's own slugs and `rehype-slug` use,
because its letter classes are those of Unicode 13 and no expression of
today's Unicode reproduces them. `linkify-it` is not used, since literal
autolinks follow GFM's rules here, but markdown-it imports it.

Bundled for a browser and minified, reading costs about 134 KB, 55 KB
gzipped; 16 KB of that gzip is markdown-it's table of HTML entities, which
lets the reader run without a DOM.

## Testing a drawer

`@canonical/markdown-core/testing` exports the corpus every drawer's tests
render: feature documents that use tags, plain Markdown documents, ordinary
prose and hostile documents, each with the HTML a drawer must produce for
it with the corpus components described in its documentation and the
number of errors `readMarkdown` reports; and hostile stored trees, each
with the tree `guardTree` returns and the HTML drawn from it. Two drawers
that pass it draw alike. It also exports seeded generators of texts and
trees whose attribute names come from a pool of hazardous names, and of
random Markdown, for checking that reading and drawing never throw, and
of trees whose elements nest at random, for checking that a guarded tree
comes out of a browser's parser as it went in.

## Public API

- `readMarkdown` — read a text into a tree, with its errors.
- `extractHeadings` — list a tree's headings with their rendered ids.
- `HEADING_ID_PREFIX` — the prefix every heading id carries.
- `ADMONITION_MARKER` — the marker that makes a quote an admonition, for a
  renderer of its own (the MDX preset of `@canonical/markdown-react` uses
  it).
- `DEFAULT_LIMITS`, `MarkdownLimits` — the default limits, and their type.
- `MarkdownTreeData`, `MarkdownRoot`, `MarkdownContent`, `MarkdownElement`,
  `MarkdownText`, `MarkdownProperties`, `MarkdownPropertyValue` — the tree
  and its nodes.
- `MarkdownError`, `ReadMarkdownOptions`, `ReadMarkdownResult`, `TagList`,
  `Heading`, `HeadingDepth` — their types.

From `@canonical/markdown-core/draw`:

- `guardTree`, `GuardTreeOptions` — rebuild a tree from what is safe to
  draw; the one call a drawer must make.
- `MAX_TREE_DEPTH`, `MAX_TREE_NODES` — how deep a tree `guardTree` draws,
  and how many nodes.
- `KNOWN_ELEMENTS`, `VOID_ELEMENTS` — the elements a tree may hold, and
  those a drawer gives no children.
- `ELEMENT_PROPERTIES`, `ELEMENT_CONTENT`, `ELEMENT_EXCLUSIONS`,
  `ElementProperties`,
  `PropertyRule`, `AllowedValue`, `ContentRule` — what each element may
  carry and hold, for a drawer that sets each property by name.
- `extractHeadings`, `Heading`, `HeadingDepth` — a tree's headings, for a
  table of contents drawn from a stored tree.
- `isTagName`, `TagList` — whether a name is a tag, drawn by a component,
  and the list of tags `guardTree` takes.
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
- `createRandom`, `generateText`, `generateTree`, `generateMarkdown`,
  `generateNesting`, `FUZZ_TAGS`, `FUZZ_ATTRIBUTE_NAMES`,
  `FUZZ_ATTRIBUTE_VALUES`, `Random` — seeded random inputs for checking
  that nothing throws, and that a guarded tree of random nesting hydrates.
- The smaller fixture documents the package's own tests use.
