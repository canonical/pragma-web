import * as files from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FENCED_CODE = /^```[\s\S]*?^```$/gm;

/** A row between two outer pipes. */
const PIPED_ROW = /^\s*\|.*\|\s*$/;

/** The row under a table's head: dashes in cells, the outer pipes optional. */
const DELIMITER_ROW = /^(?=.*\|)\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

/**
 * The lines of a page that show a Markdown table, its code left out.
 * Storybook compiles the pages without support for such tables, so one would
 * show as a paragraph of pipes: a page's tables are HTML. A table written
 * without outer pipes is known by the row under its head alone, since prose
 * may hold a pipe.
 */
const listTableRows = (page: string): readonly string[] =>
  page
    .replace(FENCED_CODE, "")
    .split("\n")
    .filter(
      (line, index, lines) =>
        PIPED_ROW.test(line) ||
        (DELIMITER_ROW.test(line) && (lines[index - 1] ?? "").trim() !== ""),
    );

describe("no page shows a raw table", () => {
  // Resolved from the package root, where the suite runs.
  const pages = files.globSync("src/**/*.mdx");

  it("finds the pages", () => {
    expect(pages).not.toHaveLength(0);
  });

  it.each([
    ["with outer pipes", "| a | b |\n| --- | --- |\n| 1 | 2 |"],
    ["without outer pipes", "a | b\n--- | ---\n1 | 2"],
    ["with aligned columns", "a | b\n:-- | --:\n1 | 2"],
    ["with a first pipe alone", "| a | b\n| --- | ---\n| 1 | 2"],
    ["with a last pipe alone", "a |\n--- |\n1 |"],
  ])("finds a table %s", (_name, table) => {
    expect(listTableRows(`Words.\n\n${table}\n`)).not.toEqual([]);
  });

  it.each([
    ["a rule between sections", "Words.\n\n---\n\nWords."],
    ["an underlined heading", "Words\n---"],
    ["a pipe in prose", "`a | b` is either."],
    ["a table in code", "```md\na | b\n--- | ---\n```"],
  ])("takes no table from %s", (_name, page) => {
    expect(listTableRows(page)).toEqual([]);
  });

  it.each(pages.map((page) => [path.basename(page), page]))(
    "%s",
    (_name, page) => {
      expect(listTableRows(files.readFileSync(page, "utf8"))).toEqual([]);
    },
  );
});
