import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import readIconNames from "./readIconNames.js";

let directory: string | undefined;

afterEach(() => {
  if (directory) rmSync(directory, { recursive: true });
  directory = undefined;
});

describe("readIconNames", () => {
  it("lists the svg files of a directory, sorted", () => {
    directory = mkdtempSync(join(tmpdir(), "icons-"));
    for (const file of ["user.svg", "arrow-down.svg", "README.md"]) {
      writeFileSync(join(directory, file), "");
    }
    expect(readIconNames(directory)).toEqual(["arrow-down", "user"]);
  });

  it("reads the ds-assets icons by default", () => {
    expect(readIconNames()).toContain("user");
  });
});
