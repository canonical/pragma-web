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
| `tagKinds` | none | What each tag's component draws: `block`, `inline` or `interactive`, as `{ Callout: "block", Link: "interactive" }`. A tag of a declared kind is placed as the HTML element of its kind; one out of place (a block tag in a line of text, an interactive tag in a link) is an error, with its line and column, and the text is read as plain Markdown, while `guardTree` unwraps one in a stored tree. A kind that does not exist throws a `TypeError`. Pass the same kinds to the drawer. |
| `idPrefix` | none | What every id in the tree starts with, and every reference to one (a footnote's link and `aria-describedby`): with `"intro-"`, `# Hello` gets `intro-user-content-hello` and the footnotes heading `intro-footnote-label`. Give each text drawn on one page its own, so their ids never collide, and pass the same prefix to `guardTree`. A prefix must start with a letter, hold only letters, digits, `_` and `-`, and end with `-`, so two prefixes can never make the same id; any other throws a `TypeError`. |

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
| CommonMark 0.31.2 | markdown-it | All 652 examples read to the trees the previous micromark reader gave; see "Differences" for what else differs |
| Tables, strikethrough | markdown-it, single tildes this package | `~a~` and `~~a~~` strike through, a single tilde pairing only with a single one; a run of three or more tildes is text, as GFM 6.5 says |
| Task list items | this package | `[ ]`, `[x]` or `[X]` at the start of an item's first paragraph |
| Footnotes | this package | GFM's syntax and markup: ids, back references, the `footnotes` section; linear in the number of notes |
| Autolink literals | this package | `www.`, `http(s)://` and e-mail addresses, to the GFM specification, including its trail and parenthesis rules |
| Admonitions | this package | `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]` alone on the first line |
| Raw HTML | markdown-it finds it | Never an element: removed when sanitising, shown as text otherwise |

### Differences from the previous reader

The trees are those the previous reader (micromark, mdast and the GFM
extensions) gave on all 652 CommonMark examples (none differs), the corpus,
the fixtures and both READMEs; the identity test keeps that reader, as a
development dependency only, to prove it. Beyond them, a differential test
nests every block and inline construct in every container, with tabs, CRLF
and Unicode, shortens each text read differently to its smallest form, and
fails on any that no class below names. Each class says which reading
follows CommonMark 0.31.2 or GFM, or, where they are silent, GitHub's
cmark-gfm; "markdown-it" means a difference this package leaves to its
parser, since correcting it would mean rewriting a rule.

#### Differences an author may meet

| Class (a smallest text) | Previous reader | This reader | Follows the specification |
|---|---|---|---|
| Table header with no pipe (`C` then `-\|`), in a quote too | a one-column table | a paragraph | previous reader (GFM 4.10: a row is cells separated by pipes; GitHub) — markdown-it requires a pipe in the header |
| Table in a quote with lazy lines | as GitHub, mostly | otherwise | previous reader (GFM 4.10; GitHub) — markdown-it |

#### Every other difference

| Class (a smallest text) | Previous reader | This reader | Follows the specification |
|---|---|---|---|
| Carriage return line endings | kept in text and code | read as line feeds | this reader (CommonMark 2.1) |
| No-break space as a fence's info | no language | `language-` and the no-break space | this reader (CommonMark 4.5 trims spaces and tabs only; GitHub) |
| Empty list item opening a container (`z` then `>-`; code then `0.`; `-\t2)`) | text | an empty item | this reader (CommonMark 5.3: only an item that would interrupt a paragraph must not be empty; GitHub) |
| Paragraph after a nested empty item (`>- -`, `>`, `>   =`) | lazy text | a paragraph | this reader (CommonMark 5.2; GitHub) |
| List item before a quote's blank lines (`>- [`, `>`, `>`) | loose | tight | this reader (CommonMark 5.3; GitHub) |
| Blank lines after indented code (`\tx` then `\t `) | kept in the code | left out | this reader (CommonMark 4.4) |
| Lines indented as code after an empty quote or a container | two code blocks | one | this reader (CommonMark 4.4; GitHub) |
| Unclosed fence over blank lines, outside a list item (`>~~~`, `>`, `>`) | empty | the blank lines | this reader (CommonMark 4.5; GitHub) |
| Hard line break after a tab (`a\t  ` then a line) | none | a break | this reader (CommonMark 6.7) |
| Emphasis delimiter runs (`*a***a*`, `\**a**`, `*_*a`) | otherwise | as GitHub | this reader (CommonMark 6.2) |
| Code span holding only a line ending (`b  `, ` `` `, ` `` `) | empty | a space | this reader (CommonMark 6.1) |
| Code span over a lazy line (`- [```` then ` -```) | keeps the lazy line's indentation | drops it | this reader (CommonMark 4.8: a paragraph's lines lose their indentation; GitHub keeps it) |
| Task item check holding a tab (`- [\t] a`), or on the item's second line | text | a task item | this reader (GFM 5.3: any whitespace in the check; GitHub reads text) |
| HTML line after a container's paragraph (`> a` then `<b>`) | ends the quote, an HTML block | a lazy line of the paragraph | this reader (CommonMark 4.6: a lone tag cannot interrupt a paragraph; GitHub ends the quote) |
| Autolink literal after a bracket (`[www.example.com`) | linked | text | this reader (GFM 6.9: only after whitespace, `*`, `_`, `~` or `(`; GitHub) |
| A footnote reference in a link's text (`[a [^1]](x)`) | a link inside the link, which a browser splits | moved just after the link | this reader (HTML allows no link in a link) |
| An autolink in a link's text (`[<https://a.b>](c)`) | a link inside the link | its text | this reader (HTML allows no link in a link) |
| `<Callout title={(x = 1)}>` alone on a line, without tags | an HTML block, hidden | text | this reader (CommonMark 6.6: no valid attribute value, so no tag) |
| Ordered items in a quote with nested bullets (two READMEs of a wider sample) | tight | loose | this reader (CommonMark 5.3) |
| E-mail domain with an empty part (`a@.f`) | linked | text | this reader (GFM 6.9: every part of the domain holds a character; `a@b-.c` stays linked, since only the last character may not be `-` or `_`) |
| Table after a table in a list item, outside the item | a paragraph | a table | this reader (GFM 4.10; GitHub) |
| No-break space after a lone tag (`<t>` and a no-break space) | a paragraph | an HTML block | previous reader (CommonMark 4.6: only spaces or tabs may follow; GitHub) — markdown-it |
| No-break space line after a table | a row | a paragraph | previous reader (CommonMark 2.1: not whitespace; GitHub) — markdown-it trims it |
| Empty list item before two blank lines (`-`, two blank lines, `-`) | one list | two lists | previous reader (CommonMark 5.2 and 5.3; GitHub) — markdown-it |
| Partial tab in a container (`>>\t\tf`, `>\t<b>`, `   -\té`) | the columns left | the tab kept, or counted whole | previous reader (CommonMark 2.2; GitHub) — markdown-it |
| Line indented as code, lazy after a container's paragraph (`>>[` then `    <script`) | a lazy line | a code block | previous reader (CommonMark 5.1; GitHub) — markdown-it |
| Lines after a link reference definition (`>[r]:x` then `f`) | stay in the paragraph | a new block, out of the quote | previous reader (CommonMark 4.7; GitHub) — markdown-it |
| Indentation in raw HTML over lines (`]<!--` then ` -->`) | dropped | kept | previous reader (CommonMark 4.8; GitHub) — markdown-it |
| Processing instruction after an unclosed comment (`\|<!--<??>`) | raw HTML | text | previous reader (CommonMark 6.6; GitHub) — markdown-it |
| Unpaired surrogate before `_` (`\ude00_)_`) | text | emphasis | previous reader (CommonMark 2.1 and 6.2: neither punctuation nor whitespace) — markdown-it |
| Inline markup in an autolink literal's path (`www.*b*`, `www.~~a~~`, `http://c[^n]`) | in the URL | read first, ending the URL | previous reader (GFM 6.9: the path runs to whitespace or `<`; GitHub) — markdown-it reads inline markup before literals are found |
| HTML block left open in a container (`- <!--`, `><!--` then `>`) | one line ending more | one line ending less | neither: this reader matches GitHub in list items, the previous reader in quotes |
| Unclosed fence in a list item over blank lines | empty | the line endings | neither: GitHub keeps the item's indentation |
| Task item check before a line ending (`- [ ] ` then `f`) | the next line after a space | after a line ending | neither: GFM 5.3 is silent; GitHub reads no task there |
| Escape or character reference in an autolink literal (`www.\[`, `www.a/?q=a&amp;b`) | kept as written | decoded first | neither: GFM 6.9 is silent; GitHub keeps the source, this reader applies CommonMark 2.4 and 2.5 first |
| Autolink literal inside an open bracket (`[ http://a`) | none linked | linked after a space | neither: GitHub links e-mail addresses there and no URL |
| Autolink literal after raw HTML or code (`<t>www._`) | as micromark finds it | as this reader finds it | neither: GFM 6.9 allows none there; GitHub links none |
| A text with tags and a stray `<` (`<3`, `a <= b`) | an error, and plain Markdown | read with its tags, no error | not a specification matter |
| Error messages for tags | micromark's, at its position | the package's own, at the tag or attribute | not a specification matter |

Single-tilde strikethrough (`~one~`, GFM 6.5), a heading or a fence over a
delimiter row and a lone tag after a table now read as the specifications
and GitHub do, as the previous reader did.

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
  table may sit is dropped. A tag whose kind `tagKinds` declares is placed,
  and its content checked, as the element of its kind (`TAG_KIND_ELEMENTS`:
  a block tag as a quote, an inline tag as emphasis, an interactive tag as
  a link, so never below a link or another interactive tag). An undeclared
  tag sits wherever text may, and its content is checked as if it were not
  there: only its component knows what it draws, so one used in a line of
  text must draw phrasing content, and one in a link's text no link or
  control.
- **Size**: a node object met twice (a tree whose nodes are shared, as
  `structuredClone` keeps them) is refused the second time, and so is every
  node past `MAX_TREE_NODES` (262,144, four for each character of the
  longest text read by default; the densest text measured makes three), so
  guarding takes time linear in the tree. A tree read with raised `limits`
  is guarded with the same `limits`, from which both bounds follow, and
  `onLimit` is called with the limit met (`maxDepth`, `maxNodes`, or
  `sharedNode` for a node object met twice) whenever anything is refused
  for one, so a drawer never draws a tree cut short without knowing. A
  drawer calls it while rendering: record or log what it reports, do not
  set state.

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

Bundled for a browser and minified, reading costs about 140 KB, 57 KB
gzipped; 16 KB of that gzip is markdown-it's table of HTML entities, which
lets the reader run without a DOM.

## Testing a drawer

`@canonical/markdown-core/testing` exports the corpus every drawer's tests
render: feature documents that use tags, plain Markdown documents, ordinary
prose and hostile documents, each with the HTML a drawer must produce for
it with the corpus components described in its documentation and the
number of errors `readMarkdown` reports; and hostile stored trees, each
with the tree `guardTree` returns and the HTML drawn from it. The HTML is
`drawCorpusHtml`'s canonical drawing of the guarded tree (`<input>`,
attributes in the tree's order, `checked=""`), so a drawer compares the
markup it draws with it once both are parsed. Two drawers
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
- `TAG_KIND_ELEMENTS`, `TagKind`, `TagKinds` — the kinds a tag may be
  declared as, and the element whose rules each kind follows.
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
- `drawCorpusHtml` — the canonical HTML the corpus expects of a guarded
  tree, written as no framework in particular writes it, so a drawer
  compares parsed markup and needs no normaliser of its own.
- `createRandom`, `generateText`, `generateTree`, `generateMarkdown`,
  `generateNesting`, `FUZZ_TAGS`, `FUZZ_ATTRIBUTE_NAMES`,
  `FUZZ_ATTRIBUTE_VALUES`, `Random` — seeded random inputs for checking
  that nothing throws, and that a guarded tree of random nesting hydrates.
- The smaller fixture documents the package's own tests use.
