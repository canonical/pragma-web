import path from "node:path";
import { describe, expect, it } from "vitest";
import { listModules } from "../../../testing/index.js";

/** The shared sheets among a bundle's modules, each by its place. */
const listSheets = (modules: readonly string[]): readonly string[] =>
  modules
    .filter((id) => /[\\/]styles[\\/].*\.css/.test(id))
    .map((id) => id.replaceAll(path.sep, "/"));

describe("an element ships its own sheets", () => {
  it("ships the search with the sheets it draws with, and no other part's", async () => {
    const entry = path.resolve("src/lib/elements/DataViewsSearch/index.ts");
    const sheets = listSheets(
      await listModules(`export { default } from ${JSON.stringify(entry)};`),
    );
    const listOf = (part: string) =>
      sheets.filter((id) => id.includes(`/${part}/`));

    expect(listOf("DataViewsSearch")).toHaveLength(1);
    for (const other of ["DataViewsQueryBar", "DataTable", "PaginationBar"]) {
      expect(listOf(other)).toEqual([]);
    }
  }, 120_000);
});
