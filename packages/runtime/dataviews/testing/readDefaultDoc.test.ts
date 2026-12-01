import { describe, expect, it } from "vitest";
import readDefaultDoc from "./readDefaultDoc.js";

const sources = new Map([
  [
    "/lib/Provider.tsx",
    "/** Mounts. */\nexport default function Provider() {}",
  ],
  ["/lib/readA.ts", "/** Reads. */\nexport default function readA() {}"],
  ["/lib/bare.ts", "export const bare = 1;"],
]);

describe("readDefaultDoc", () => {
  it("reads the default export's TSDoc of a .tsx module", () => {
    expect(readDefaultDoc(sources, "/lib/index.ts", "./Provider.js")).toBe(
      "/** Mounts. */",
    );
  });

  it("reads the default export's TSDoc of a .ts module", () => {
    expect(readDefaultDoc(sources, "/lib/index.ts", "./readA.js")).toBe(
      "/** Reads. */",
    );
  });

  it("reads null for a module with no default export", () => {
    expect(readDefaultDoc(sources, "/lib/index.ts", "./bare.js")).toBeNull();
  });

  it("reads null for a module not among the sources", () => {
    expect(readDefaultDoc(sources, "/lib/index.ts", "./gone.js")).toBeNull();
  });
});
