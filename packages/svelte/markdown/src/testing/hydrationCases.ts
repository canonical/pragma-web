import {
  featureDocuments,
  hostileDocuments,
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

/** Every case the server renders ahead of the hydration tests. */
export const hydrationCases: Readonly<Record<string, HydrationFixtureProps>> = {
  ...modeCases,
  ...featureCases,
  ...hostileCases,
};
