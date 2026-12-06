import {
  createRandom,
  featureDocuments,
  generateMarkdown,
  generateText,
  generateTree,
  hostileDocuments,
  hostileTrees,
} from "@canonical/markdown-core/testing";
import type { FixtureTags, HydrationFixtureProps } from "./types.js";

/** A text with an admonition, a table, a footnote and an interactive tag. */
export const COUNTER_TEXT = `# Counting

A paragraph with a [link](https://example.com) and a footnote.[^1]

> [!NOTE]
> An admonition.

| a | b |
| - | - |
| 1 | 2 |

<Counter label="Clicks" />

[^1]: The note.
`;

/** The same text with no tag, for plain Markdown. */
export const PLAIN_TEXT = COUNTER_TEXT.replace(/<Counter.*\n/, "");

/** One mode of drawing, rendered on the server and hydrated. */
export const modeCases: Readonly<Record<string, HydrationFixtureProps>> = {
  Markdown: { source: PLAIN_TEXT, tags: "none" },
  "Markdown with tags": { source: COUNTER_TEXT, tags: "counter" },
  "a stored tree": { source: COUNTER_TEXT, tags: "counter", stored: true },
};

/**
 * A text drawn with an id prefix from `$props.id()`, which a browser-only
 * render would number differently from the server.
 */
export const generatedIdCase: HydrationFixtureProps = {
  source: PLAIN_TEXT,
  tags: "none",
  generatedIdPrefix: true,
};

/** Every feature document that reads without errors, with its tags. */
export const featureCases: Readonly<Record<string, HydrationFixtureProps>> =
  Object.fromEntries(
    featureDocuments
      .filter((document) => document.errors === 0)
      .map((document) => [
        document.id,
        { source: document.source, tags: "corpus" as const },
      ]),
  );

const HOSTILE_TAGS: readonly FixtureTags[] = ["none", "corpus", "spreading"];

/**
 * Every hostile document, drawn with no tags, the corpus tags and a tag that
 * spreads every prop onto an element, sanitised and not, read and stored.
 */
export const hostileCases: Readonly<Record<string, HydrationFixtureProps>> =
  Object.fromEntries(
    hostileDocuments.flatMap((document) =>
      HOSTILE_TAGS.flatMap((tags) =>
        [true, false].flatMap((sanitize) =>
          [false, true].map((stored) => [
            `${document.id} ${tags} sanitize:${sanitize} stored:${stored}`,
            { source: document.source, tags, sanitize, stored },
          ]),
        ),
      ),
    ),
  );

/**
 * Every hostile stored tree, drawn with the corpus tags and with tags that
 * spread every prop onto an element.
 */
export const hostileTreeCases: Readonly<Record<string, HydrationFixtureProps>> =
  Object.fromEntries(
    hostileTrees.flatMap(({ id, tree }) =>
      (["corpus", "spreading"] as const).map((tags) => [
        `${id} ${tags}`,
        { tree: JSON.parse(JSON.stringify(tree)), tags },
      ]),
    ),
  );

/** An element of a stored tree. */
function node(tagName: string, ...children: unknown[]): unknown {
  return { type: "element", tagName, properties: {}, children };
}

/** A text node of a stored tree. */
function text(value: string): unknown {
  return { type: "text", value };
}

/** A paragraph holding the same node object twice. */
function sharedNodeParagraph(): unknown {
  const shared = node("em", text("b"));
  return node("p", shared, text(" "), shared);
}

/**
 * Stored trees with an element where HTML does not allow it, which a browser
 * would move, or below an ancestor it may not have (a link or a checkbox in a
 * link); the guard unwraps it, so the page hydrates.
 */
export const nestingCases: Readonly<Record<string, HydrationFixtureProps>> =
  Object.fromEntries(
    (
      [
        [
          "a paragraph in a paragraph",
          node("p", text("a"), node("p", text("b"))),
        ],
        ["a div in a paragraph", node("p", text("a"), node("div", text("b")))],
        ["a heading in a paragraph", node("p", node("h1", text("b")))],
        ["a link in a link", node("a", text("a"), node("a", text("b")))],
        ["a list item outside a list", node("p", node("li", text("b")))],
        ["a row outside a table", node("tr", node("td", text("b")))],
        [
          "text directly in a table",
          node(
            "table",
            text("x"),
            node("tbody", node("tr", node("td", text("c")))),
          ),
        ],
        [
          "a cell in a list",
          node("ul", node("li", text("a")), node("td", text("b"))),
        ],
        [
          "a block tag in a list",
          node("ul", node("Callout", node("li", text("b")))),
        ],
        ["a list in a paragraph", node("p", node("ul", node("li", text("b"))))],
        [
          "a paragraph in code",
          node("pre", node("code", node("p", text("b")))),
        ],
        [
          "a link below a link, deeper",
          node("p", node("a", node("em", node("a", text("b"))))),
        ],
        [
          "an input below a link",
          node("p", node("a", node("strong", node("input")), text("b"))),
        ],
      ] as const
    ).map(([name, element]) => [
      name,
      { tree: { type: "root", children: [element] }, tags: "corpus" as const },
    ]),
  );

/** The kinds the corpus tags are declared with in the tag-kind cases. */
const KINDS = { Link: "interactive", Callout: "block" } as const;

/**
 * Declared tags out of place: an interactive tag inside a link and inside
 * itself, and a block tag in a line of text. A text holding one reads as
 * plain Markdown; a stored tree holding one has it unwrapped by the guard.
 * Either way the page hydrates.
 */
export const tagKindCases: Readonly<Record<string, HydrationFixtureProps>> = {
  "an interactive tag inside a link": {
    tree: {
      type: "root",
      children: [
        node(
          "p",
          node("a", text("a "), {
            type: "element",
            tagName: "Link",
            properties: { href: "/b" },
            children: [text("b")],
          }),
        ),
      ],
    },
    tags: "corpus",
    tagKinds: KINDS,
  },
  "an interactive tag inside itself": {
    source: 'See <Link href="/a">a <Link href="/b">b</Link></Link> now.',
    tags: "corpus",
    tagKinds: KINDS,
  },
  "a block tag in a line of text": {
    source: 'Before <Callout title="x">inside</Callout> after.',
    tags: "corpus",
    tagKinds: KINDS,
  },
  "a node met twice, which draws nothing": {
    tree: { type: "root", children: [sharedNodeParagraph()] },
    tags: "corpus",
  },
  "a block tag in a line of a stored tree": {
    tree: {
      type: "root",
      children: [
        node("p", text("Before "), {
          type: "element",
          tagName: "Callout",
          properties: { title: "x" },
          children: [text("inside")],
        }),
      ],
    },
    tags: "corpus",
    tagKinds: KINDS,
  },
};

/** A text and a stored tree using a name every object inherits. */
export const inheritedNameCases: Readonly<
  Record<string, HydrationFixtureProps>
> = {
  "a tag's attribute": {
    source: '<Button hasOwnProperty="x">kept</Button>',
    tags: "fuzz-spreading",
  },
  "a stored tree's property": {
    tree: JSON.parse(
      '{"type":"root","children":[{"type":"element","tagName":"p","properties":{"hasOwnProperty":"x"},"children":[{"type":"text","value":"kept"}]}]}',
    ),
    tags: "fuzz-spreading",
  },
};

/** How many seeded cases each fuzz run draws. */
const RUNS = 120;

/** Seeded cases from one of the core's generators. */
function fuzz(
  name: string,
  seed: number,
  build: (random: () => number) => Omit<HydrationFixtureProps, "tags">,
): [string, HydrationFixtureProps][] {
  const random = createRandom(seed);
  return Array.from({ length: RUNS }, (_, run) => build(random)).flatMap(
    (props, run) =>
      (["fuzz", "fuzz-spreading"] as const).map(
        (tags): [string, HydrationFixtureProps] => [
          `${name} #${run} ${tags}`,
          { ...props, tags },
        ],
      ),
  );
}

/**
 * Texts and stored trees from the core's seeded generators, each drawn with
 * tag components that name their props and with ones that spread every prop
 * onto an element.
 */
export const fuzzCases: Readonly<Record<string, HydrationFixtureProps>> =
  Object.fromEntries([
    ...fuzz("text, sanitised", 11, (random) => ({
      source: generateText(random),
    })),
    ...fuzz("text, unsanitised", 12, (random) => ({
      source: generateText(random),
      sanitize: false,
    })),
    ...fuzz("stored tree", 13, (random) => ({
      tree: generateTree(random),
    })),
    ...fuzz("Markdown", 14, (random) => ({
      source: generateMarkdown(random),
    })),
  ]);

/** Every case the server renders ahead of the hydration tests. */
export const hydrationCases: Readonly<Record<string, HydrationFixtureProps>> = {
  ...modeCases,
  "an id prefix from $props.id()": generatedIdCase,
  ...featureCases,
  ...hostileCases,
  ...hostileTreeCases,
  ...nestingCases,
  ...tagKindCases,
  ...inheritedNameCases,
  ...fuzzCases,
};
