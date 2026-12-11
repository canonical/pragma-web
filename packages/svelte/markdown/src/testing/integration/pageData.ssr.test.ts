import { readMarkdown } from "@canonical/markdown-core";
import {
  featureDocuments,
  markdownDocuments,
} from "@canonical/markdown-core/testing";
import { parse, stringify } from "devalue";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { MarkdownTree } from "../../lib/index.js";
import { corpusComponents } from "../corpus/index.js";
import normalizeMarkup from "../normalizeMarkup.js";

/**
 * A tree returned from a SvelteKit `load` reaches the page through devalue,
 * Kit's serialiser for page data: it must come back the same and draw the
 * same markup.
 */
describe("a tree as SvelteKit page data", () => {
  it.each(
    [...featureDocuments, ...markdownDocuments].map((document) => [
      document.id,
      document,
    ]),
  )("survives devalue and draws the same for %s", (_id, { source }) => {
    const { tree } = readMarkdown(source, { tags: corpusComponents });
    const revived = parse(stringify({ tree })).tree;

    expect(revived).toEqual(JSON.parse(JSON.stringify(tree)));
    const draw = (drawn: typeof tree) =>
      normalizeMarkup(
        render(MarkdownTree, {
          props: { tree: drawn, components: corpusComponents },
        }).body,
      );
    expect(draw(revived)).toBe(draw(tree));
  });
});
