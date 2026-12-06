import { JSDOM } from "jsdom";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { corpusComponents } from "../../testing/corpus/index.js";
import findHazards from "../../testing/findHazards.js";
import { hostileDocuments } from "../../testing/fixtures.js";
import normalizeMarkup from "../../testing/normalizeMarkup.js";
import { defaultComponents } from "../elements/index.js";
import type { MarkdownComponents } from "../types.js";
import Markdown from "./Markdown.svelte";

/** Render a text on the server, in the standard spelling of its markup. */
function draw(
  source: string,
  components?: MarkdownComponents,
  sanitize = true,
): string {
  return normalizeMarkup(
    render(Markdown, {
      props: { source, sanitize, ...(components && { components }) },
    }).body,
  );
}

describe("Markdown", () => {
  it("reads plain Markdown when the map has no capitalised key", () => {
    expect(draw('<Callout title="x">\n\nhi\n\n</Callout>')).toBe(
      "\n<p>hi</p>\n",
    );
  });

  it("draws a tag the map has a component for, its children as a snippet", () => {
    expect(
      draw('<Callout title="x">\n\n**hi**\n\n</Callout>', corpusComponents),
    ).toBe(
      '<aside class="callout" data-title="x"><p><strong>hi</strong></p></aside>',
    );
  });

  it("passes a bare attribute as true and leaves out the children of an empty tag", () => {
    expect(draw("<Callout open />", corpusComponents)).toBe(
      '<aside class="callout" data-open="true"></aside>',
    );
  });

  it("draws a text with a problem in its tags as plain Markdown, silently", () => {
    expect(
      draw('<Callout title="x">\n\nPress <kbd>K</kbd>\n\n</Callout>', {
        ...defaultComponents,
        ...corpusComponents,
      }),
    ).toBe("\n<p>Press K</p>\n");
  });

  describe.each([true, false])("sanitize: %s", (sanitize) => {
    it.each(hostileDocuments.map((document) => [document.id, document]))(
      "leaves nothing that runs for %s",
      (_id, document) => {
        const page = new JSDOM(
          draw(document.source, defaultComponents, sanitize),
        );

        expect(findHazards(page.window.document.body)).toEqual([]);
      },
    );
  });
});
