# @canonical/markdown-core

Reads Markdown into a plain, sanitised HTML syntax tree that any framework can
draw. It holds what every renderer must agree on: the parsing presets
(GitHub-flavoured Markdown and admonitions), heading ids, the sanitising
schema, and the rules a drawer applies to a tree before drawing it. It imports
no framework; `@canonical/markdown-react` draws its trees in React.

## Installation

```bash
bun add @canonical/markdown-core
```

## Reading

```ts
import { readMarkdown } from "@canonical/markdown-core";

const { tree, errors } = readMarkdown(source);
```

`tree` is the document's HTML syntax tree (hast) as plain data: it survives
`JSON.stringify` and `JSON.parse`, so it can be read once, stored, and drawn
later. It is sanitised against a GitHub-like allow-list unless
`{ sanitize: false }` is passed; raw HTML never becomes elements either way,
and links and image sources with an unsafe protocol are emptied. `errors` is
a list of `{ line, column, message }`. Reading is synchronous.

## Drawing

A drawer imports from `@canonical/markdown-core/draw`, which has no Markdown
parser in its module graph. `guardTree` rebuilds an untrusted tree from what
is safe to draw; every drawer runs it, so drawers for different frameworks
draw the same elements and attributes.

## Public API

- `readMarkdown` — read a Markdown source into a tree.
- `extractHeadings` — list a document's headings with their rendered ids.
- `remarkPreset`, `rehypePreset` — the unified plugins every renderer runs.
- `HEADING_ID_PREFIX` — the prefix every heading id carries.
- `MarkdownTreeData`, `MarkdownError`, `ReadMarkdownOptions`,
  `ReadMarkdownResult`, `Heading`, `HeadingDepth` — their types.

From `@canonical/markdown-core/draw`:

- `guardTree`, `GuardTreeOptions` — rebuild a tree from what is safe to draw.
- `ADMONITION_KINDS`, `isAdmonitionKind`, `AdmonitionKind` — the five
  admonition kinds a drawer's elements present.

From `@canonical/markdown-core/testing`: the documents the package's tests and
every drawer's tests render.
