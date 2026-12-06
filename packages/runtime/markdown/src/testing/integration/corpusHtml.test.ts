import { describe, expect, it } from "vitest";
import { guardTree } from "../../lib/guardTree/index.js";
import { readMarkdown } from "../../lib/readMarkdown/index.js";
import type { MarkdownRoot } from "../../lib/tree/types.js";
import {
  CORPUS_TAGS,
  featureDocuments,
  hostileDocuments,
  hostileTrees,
  markdownDocuments,
  proseDocuments,
} from "../corpus.js";
import { drawCorpusHtml } from "../drawCorpusHtml.js";

describe("the corpus's HTML", () => {
  it.each(
    [
      ...featureDocuments,
      ...markdownDocuments,
      ...proseDocuments,
      ...hostileDocuments,
    ].map((document) => [document.id, document]),
  )("is the canonical drawing of %s's guarded tree", (_id, document) => {
    const { tree } = readMarkdown(document.source, { tags: CORPUS_TAGS });

    expect(drawCorpusHtml(guardTree(tree, { tagNames: CORPUS_TAGS }))).toBe(
      document.html,
    );
  });

  it.each(hostileTrees.map((entry) => [entry.id, entry]))(
    "is the canonical drawing of stored tree %s's guarded tree",
    (_id, { guarded, html }) => {
      expect(drawCorpusHtml(guarded as MarkdownRoot)).toBe(html);
    },
  );

  it("writes void elements, booleans, lists and escapes as HTML does", () => {
    expect(
      drawCorpusHtml({
        type: "root",
        children: [
          {
            type: "element",
            tagName: "input",
            properties: { type: "checkbox", checked: false, disabled: true },
            children: [],
          },
          {
            type: "element",
            tagName: "Badge",
            properties: { count: "3" },
            children: [{ type: "text", value: "dropped" }],
          },
          {
            type: "element",
            tagName: "code",
            properties: { className: ["language-a", "b"], title: 'a"&' },
            children: [{ type: "text", value: "<&>" }],
          },
        ],
      }),
    ).toBe(
      '<input type="checkbox" disabled=""><span class="badge" data-count="3"></span><code class="language-a b" title="a&quot;&amp;">&lt;&amp;&gt;</code>',
    );
  });
});
