import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import normalizeFrameworkPath from "./normalizeFrameworkPath.js";

describe("normalizeFrameworkPath", () => {
  it("keeps a literal backslash in a POSIX path", () => {
    const path = posix.dirname(
      fileURLToPath(
        "file:///home/team%5Carchive/pragma/node_modules/@storybook/sveltekit/package.json",
        { windows: false },
      ),
    );
    expect(path).toBe(
      "/home/team\\archive/pragma/node_modules/@storybook/sveltekit",
    );
    expect(normalizeFrameworkPath(path, "linux")).toBe(path);
  });

  it("writes a Windows path with forward slashes", () => {
    expect(
      normalizeFrameworkPath(
        "H:\\pragma\\node_modules\\@storybook\\sveltekit",
        "win32",
      ),
    ).toBe("H:/pragma/node_modules/@storybook/sveltekit");
  });
});
