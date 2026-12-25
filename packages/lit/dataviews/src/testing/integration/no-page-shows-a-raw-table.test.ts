import * as files from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FENCED_CODE = /^```[\s\S]*?^```$/gm;

/**
 * The lines of a page that are a Markdown table's, its code left out.
 * Storybook compiles the pages without support for such tables, so one would
 * show as a paragraph of pipes: a page's tables are HTML.
 */
const listPipeRows = (page: string): readonly string[] =>
  page.replace(FENCED_CODE, "").match(/^\s*\|.*\|\s*$/gm) ?? [];

describe("no page shows a raw table", () => {
  // Resolved from the package root, where the suite runs.
  const pages = files.globSync("src/**/*.mdx");

  it("finds the pages", () => {
    expect(pages).not.toHaveLength(0);
  });

  it.each(pages.map((page) => [path.basename(page), page]))(
    "%s",
    (_name, page) => {
      expect(listPipeRows(files.readFileSync(page, "utf8"))).toEqual([]);
    },
  );
});
