/**
 * A page's tables are HTML. Storybook compiles its pages without support for
 * Markdown's pipe tables, so one would show as a paragraph of pipes.
 */

import { describe, expect, it } from "vitest";

const PAGES = import.meta.glob<string>("../../**/*.mdx", {
  eager: true,
  query: "?raw",
  import: "default",
});

const FENCED_CODE = /^```[\s\S]*?^```$/gm;

/** The lines of a page that are a pipe table's, its fenced code left out. */
const listPipeRows = (page: string): string[] =>
  page.replace(FENCED_CODE, "").match(/^\s*\|.*\|\s*$/gm) ?? [];

describe("no page shows a raw table", () => {
  for (const [path, page] of Object.entries(PAGES)) {
    it(path.replace(/^.*\//, ""), () => {
      expect(listPipeRows(page)).toEqual([]);
    });
  }
});
