/// <reference types="vite/types/importMeta.d.ts" />
import * as core from "@canonical/dataviews-core";
import * as coreIndexedDB from "@canonical/dataviews-core/indexeddb";
import { beforeAll, describe, expect, it } from "vitest";
import { readEntryExports } from "../../../testing/index.js";

/** What this test reads of a story. */
type ShownStory = {
  readonly parameters?: {
    readonly docs?: { readonly source?: { readonly code?: string } };
  };
};

type StoryModule = Readonly<Record<string, ShownStory>>;

type StoryModules = Readonly<Record<string, () => Promise<StoryModule>>>;

/** The stories of the query bar's blocks, which no entry exports. */
const BLOCKS: StoryModules = import.meta.glob<StoryModule>(
  "../../lib/elements/DataViewsQueryBar/common/*.stories.ts",
);

/** Every other story, but the renderer tutorial's, whose page shows its files. */
const PUBLIC: StoryModules = import.meta.glob<StoryModule>([
  "../../**/*.stories.ts",
  "!../../lib/elements/DataViewsQueryBar/common/*",
  "!../../docs/guides/BuildARenderer/*",
]);

/** The code each story of the modules shows, by its file and its name. */
const readShownCode = async (
  modules: StoryModules,
): Promise<Readonly<Record<string, string | undefined>>> => {
  const loaded = await Promise.all(
    Object.entries(modules).map(async ([path, load]) => {
      const { default: _meta, ...stories } = await load();
      return Object.entries(stories).map(([name, { parameters }]) => [
        `${path.replace(/^.*\//, "")} ${name}`,
        parameters?.docs?.source?.code,
      ]);
    }),
  );
  return Object.fromEntries(loaded.flat());
};

/** The names an application may import, by what it imports them from. */
const listEntries = (): Readonly<Record<string, readonly string[]>> => ({
  "@canonical/dataviews-core": Object.keys(core),
  "@canonical/dataviews-core/indexeddb": Object.keys(coreIndexedDB),
  ...Object.fromEntries(
    Object.entries(readEntryExports()).map(([entry, names]) => [
      `@canonical/dataviews-lit${entry.slice(1)}`,
      names,
    ]),
  ),
});

const IMPORT = /^import (?:(type )?([^"]+?) from )?"([^"]+)";/gm;

/** What of a story's own the code holds: nothing an application could write. */
const HELPERS =
  /storybook|testing|\buseMemo\b|\buseStoryProvider\b|\brender(Over|With|Block)\b|\bcanvasElement\b/;

/** What is wrong with the code one story shows, in words. */
const listFaults = (
  code: string | undefined,
  entries: Readonly<Record<string, readonly string[]>>,
): readonly string[] => {
  if (code === undefined) return ["declares no code"];
  const helper = HELPERS.exec(code);
  const faults = helper === null ? [] : [`holds ${helper[0]}`];
  for (const [, allTypes, clause = "", from = ""] of code.matchAll(IMPORT)) {
    if (!from.startsWith("@canonical/dataviews-")) continue;
    const offered = entries[from];
    if (offered === undefined) {
      faults.push(`imports from ${from}, which is no entry`);
      continue;
    }
    for (const spelled of clause.replace(/[{}\n]/g, "").split(",")) {
      const name = `${allTypes ?? ""}${spelled.trim()}`;
      // The core's types are in no module a test can read.
      const isUnread = name.startsWith("type ") && from.includes("-core");
      if (name !== "" && !isUnread && !offered.includes(name)) {
        faults.push(`imports ${name}, which ${from} does not export`);
      }
    }
  }
  return faults;
};

/** The faults of each story that has any. */
const listFaulty = (
  shown: Readonly<Record<string, string | undefined>>,
): Readonly<Record<string, readonly string[]>> => {
  const entries = listEntries();
  return Object.fromEntries(
    Object.entries(shown)
      .map(([story, code]) => [story, listFaults(code, entries)] as const)
      .filter(([, faults]) => faults.length > 0),
  );
};

describe("shown code is application code", () => {
  let shown: Readonly<Record<string, string | undefined>>;
  let blocks: Readonly<Record<string, string | undefined>>;
  beforeAll(async () => {
    shown = await readShownCode(PUBLIC);
    blocks = await readShownCode(BLOCKS);
  }, 60_000);

  it("on every public part: it takes from the packages only what they export", () => {
    expect(Object.keys(shown)).not.toHaveLength(0);
    expect(listFaulty(shown)).toEqual({});
  });

  it("on every block: it shows the block, with no helper or test step of its story, and says that it is private", () => {
    expect(Object.keys(blocks)).not.toHaveLength(0);
    expect(listFaulty(blocks)).toEqual({});
    for (const code of Object.values(blocks)) {
      expect(code).toMatch(/^\/\/ Private: /);
      expect(code).toMatch(
        /\brender(Query|Filter)\w+\(|<ds-data-views-query-bar /,
      );
      expect(code).not.toMatch(/\b(render|play):/);
    }
  });
});
