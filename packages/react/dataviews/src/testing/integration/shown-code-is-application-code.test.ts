/**
 * The code a story of a public part shows is code an application can paste:
 * it is declared, it imports nothing of the stories' or the tests' own, and
 * each value it takes from the packages is one they export.
 */

import * as core from "@canonical/dataviews-core";
import * as coreBindings from "@canonical/dataviews-core/bindings";
import * as coreIndexedDB from "@canonical/dataviews-core/indexeddb";
import { describe, expect, it } from "vitest";
import * as root from "../../index.js";
import * as virtualization from "../../lib/virtualization/index.js";

/** What this test reads of a story. */
type ShownStory = {
  readonly tags?: readonly string[];
  readonly parameters?: {
    readonly docs?: { readonly source?: { readonly code?: string } };
  };
};

/**
 * Every story module but those of the blocks the package does not export
 * and of the renderer tutorial, whose page shows its files.
 */
const MODULES = import.meta.glob<Record<string, ShownStory>>(
  [
    "../../**/*.stories.tsx",
    "!../../lib/component/**",
    "!../../lib/group/**",
    "!../../docs/guides/BuildARenderer/**",
  ],
  { eager: true },
);

/** The names each entry an application imports from exports. */
const ENTRIES: Readonly<Record<string, object>> = {
  "@canonical/dataviews-core": core,
  "@canonical/dataviews-core/bindings": coreBindings,
  "@canonical/dataviews-core/indexeddb": coreIndexedDB,
  "@canonical/dataviews-react": root,
  "@canonical/dataviews-react/virtualization": virtualization,
};

const IMPORT = /import\s+(type\s+)?(.+?)\s+from\s+"([^"]+)"/gs;

/** What is wrong with the code one story shows, in words; empty when nothing is. */
const listFaults = (code: string | undefined): string[] => {
  if (code === undefined) return ["declares no code"];
  const faults = /<Component\b/.test(code) ? ["places a Component"] : [];
  for (const [, type, clause = "", from = ""] of code.matchAll(IMPORT)) {
    if (/storybook|testing/.test(from)) faults.push(`imports from ${from}`);
    const names = clause
      .replace(/[{}]/g, "")
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name !== "");
    if (names.includes("Component")) faults.push("imports a Component");
    const entry = ENTRIES[from];
    if (entry === undefined) {
      if (from.startsWith("@canonical/dataviews-")) {
        faults.push(`imports from ${from}, which is no entry`);
      }
      continue;
    }
    for (const name of names) {
      if (type === undefined && !name.startsWith("type ") && !(name in entry)) {
        faults.push(`imports ${name}, which ${from} does not export`);
      }
    }
  }
  return faults;
};

describe("shown code is application code", () => {
  for (const [path, { default: _meta, ...stories }] of Object.entries(
    MODULES,
  )) {
    describe(path.replace(/^.*\//, ""), () => {
      for (const [name, story] of Object.entries(stories)) {
        // A story kept off display has no code to show.
        if (story.tags?.includes("!dev")) continue;
        it(name, () => {
          expect(listFaults(story.parameters?.docs?.source?.code)).toEqual([]);
        });
      }
    });
  }
});
