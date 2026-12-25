// @vitest-environment jsdom
import * as core from "@canonical/dataviews-core";
import * as coreIndexedDB from "@canonical/dataviews-core/indexeddb";
import type { StoryContext } from "@storybook/svelte-vite";
import { beforeAll, describe, expect, it } from "vitest";
import preview from "../../../.storybook/preview.js";
import { readEntryExports } from "../../../testing/index.js";

type StoryModule = Readonly<
  Record<string, Pick<StoryContext, "parameters" | "tags">>
>;

/** The code each story shows, by its file and its name. */
type Shown = Readonly<Record<string, string>>;

/** What stands in for the code of a story that declares none. */
const UNDECLARED = "the story's own code";

const modules = import.meta.glob<StoryModule>("../../**/*.stories.svelte");

/** The query bar's blocks, which no entry exports. */
const BLOCKS = /\/lib\/(?:component|group)\//;

/** The renderer guide, whose page shows its files. */
const GUIDE = /\/BuildARenderer\//;

/** What a page shows of each story of the files taken, but those kept off it. */
const readShown = async (
  isTaken: (path: string) => boolean,
): Promise<Shown> => {
  const show = preview.parameters?.docs?.source?.transform;
  const loaded = await Promise.all(
    Object.entries(modules)
      .filter(([path]) => isTaken(path))
      .map(async ([path, load]) => {
        const {
          default: _meta,
          __namedExportsOrder,
          ...stories
        } = await load();
        return Object.entries(stories)
          .filter(([, { tags = [] }]) => !tags.includes("!dev"))
          .map(([name, story]) => [
            `${path.replace(/^.*\//, "")} ${name}`,
            show?.(UNDECLARED, story),
          ]);
      }),
  );
  return Object.fromEntries(loaded.flat());
};

/** The names an application may import, by what it imports them from. */
const ENTRIES: Readonly<Record<string, readonly string[]>> = {
  "@canonical/dataviews-core": Object.keys(core),
  "@canonical/dataviews-core/indexeddb": Object.keys(coreIndexedDB),
  ...Object.fromEntries(
    Object.entries(readEntryExports()).map(([entry, names]) => [
      `@canonical/dataviews-svelte${entry.slice(1)}`,
      names,
    ]),
  ),
};

const IMPORT = /^ *import (type )?([^"]+?) from "([^"]+)";/gm;

/** A path of the stories' own, or a module of tests. */
const HELPERS = /storybook|testing|"\.\.\//;

/** Where each file of a sample starts: the comment that names it. */
const FILE_START = /^(?=\/\/ \S+\.ts$|<!-- \S+\.svelte -->$)/m;

/** What uses no name: comments, though not the slashes of an address. */
const COMMENTS = /<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm;

/** The names each file of a sample imports and never uses. */
const listUnused = (code: string): readonly string[] =>
  code.split(FILE_START).flatMap((file) => {
    const used = file.replace(COMMENTS, "").replace(IMPORT, "");
    return [...file.matchAll(IMPORT)]
      .flatMap(([, , clause = ""]) => clause.replace(/[{}\n]/g, "").split(","))
      .map((spelled) => spelled.trim().replace(/^.* as |^type /, ""))
      .filter((name) => name !== "" && !new RegExp(`\\b${name}\\b`).test(used));
  });

/** What is wrong with the code one story shows, in words. */
const listFaults = (code: string): readonly string[] => {
  if (code === UNDECLARED) return ["declares no code"];
  const helper = HELPERS.exec(code);
  const faults = [
    ...(helper === null ? [] : [`holds ${helper[0]}`]),
    ...listUnused(code).map((name) => `imports ${name}, which it never uses`),
  ];
  for (const [, allTypes, clause = "", from = ""] of code.matchAll(IMPORT)) {
    if (!from.startsWith("@canonical/dataviews-")) continue;
    const offered = ENTRIES[from];
    if (offered === undefined) {
      faults.push(`imports from ${from}, which is no entry`);
      continue;
    }
    for (const spelled of clause.replace(/[{}\n]/g, "").split(",")) {
      const name = `${allTypes ?? ""}${spelled.trim()}`;
      // The core's types are in no module a test can read.
      const isUnread = name.startsWith("type ") && from.includes("-core");
      if (spelled.trim() !== "" && !isUnread && !offered.includes(name)) {
        faults.push(`imports ${name}, which ${from} does not export`);
      }
    }
  }
  return faults;
};

/** The faults of each story that has any. */
const listFaulty = (shown: Shown): Readonly<Record<string, unknown>> =>
  Object.fromEntries(
    Object.entries(shown)
      .map(([story, code]) => [story, listFaults(code)] as const)
      .filter(([, faults]) => faults.length > 0),
  );

describe("shown code is application code", () => {
  let parts: Shown = {};
  let blocks: Shown = {};
  beforeAll(async () => {
    [parts, blocks] = await Promise.all([
      readShown((path) => !BLOCKS.test(path) && !GUIDE.test(path)),
      readShown((path) => BLOCKS.test(path)),
    ]);
  }, 120_000);

  it("on every public part: it takes from the packages only what they export", () => {
    // Stories that did not load would show nothing wrong.
    expect(Object.keys(parts)).not.toHaveLength(0);
    expect(listFaulty(parts)).toEqual({});
  });

  it("on every block: it shows the block, and says that it is private", () => {
    expect(Object.keys(blocks)).not.toHaveLength(0);
    expect(listFaulty(blocks)).toEqual({});
    for (const [story, code] of Object.entries(blocks)) {
      expect(code, story).toMatch(/^<!-- Private: /);
      expect(code, story).toMatch(/<(?:Query|Filter|DataViewsQueryBar)/);
    }
  });

  it("finds a helper, a name no entry exports and an entry that is none", () => {
    expect(
      listFaults(`import Host from "../../storybook/Host.svelte";
  import {
    DataViews,
    DataViewsCards,
  } from "@canonical/dataviews-svelte";
  import type { Hidden } from "@canonical/dataviews-svelte";
  import { machines } from "@canonical/dataviews-core/samples";
  <Host {machines}><DataViews /><DataViewsCards {...hidden as Hidden} /></Host>`),
    ).toEqual([
      'holds "../',
      "imports DataViewsCards, which @canonical/dataviews-svelte does not export",
      "imports type Hidden, which @canonical/dataviews-svelte does not export",
      "imports from @canonical/dataviews-core/samples, which is no entry",
    ]);
  });

  it("finds a name imported and never used, in the file that imports it", () => {
    expect(
      listFaults(`// columns.ts
import { type Machine, machineCollection } from "./machines.js";

export const columns = createColumns({ collection: machineCollection });

<!-- Machines.svelte -->
<script lang="ts">
  import { columns } from "./columns.js";
  import { machines as rows } from "./machines.js";
  // The columns stand in a module of their own.
</script>

<DataViews {rows} />`),
    ).toEqual([
      "imports Machine, which it never uses",
      "imports columns, which it never uses",
    ]);
  });
});
