import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  argDifferences,
  readArgNames,
  readStoryIndex,
  readSvelteArgNames,
  type StoryIndexEntry,
} from "../../../testing/index.js";

type ArgNames = Readonly<Record<string, readonly string[]>>;

const isStory = ({ type }: StoryIndexEntry): boolean => type === "story";

/** The names of the args each story of a package starts with, by its id. */
const listArgNames = (
  folder: string,
  entries: readonly StoryIndexEntry[],
): ArgNames => {
  const files = new Set(
    entries.filter(isStory).map((entry) => entry.importPath),
  );
  return Object.fromEntries(
    [...files].flatMap((file) => {
      const written = entries.filter(
        (entry) => isStory(entry) && entry.importPath === file,
      );
      const read = file.endsWith(".svelte") ? readSvelteArgNames : readArgNames;
      const names = read(
        readFileSync(path.join(folder, file), "utf8"),
        written.map(({ exportName = "" }) => exportName),
      );
      return written.map(({ id, exportName = "" }) => [
        id,
        names[exportName] ?? [],
      ]);
    }),
  );
};

/** What one list of args has over the other, each marked by whose it is. */
const listDifferences = (reacts: readonly string[], own: readonly string[]) =>
  [
    ...reacts.filter((name) => !own.includes(name)).map((name) => `- ${name}`),
    ...own.filter((name) => !reacts.includes(name)).map((name) => `+ ${name}`),
  ].sort();

/** The differences the list accepts, by story: an entry for none stands as one. */
const listAccepted = (entries: readonly StoryIndexEntry[]): ArgNames => {
  const accepted: Record<string, readonly string[]> = {};
  for (const { where, reacts, own } of argDifferences) {
    const names = listDifferences([reacts], own === undefined ? [] : [own]);
    const ids = entries
      .filter(
        (entry) => isStory(entry) && [entry.id, entry.title].includes(where),
      )
      .map(({ id }) => id);
    for (const id of ids.length === 0 ? [where] : ids) {
      accepted[id] = [...(accepted[id] ?? []), ...names].sort();
    }
  }
  return accepted;
};

describe("every story and page is React's, one to one", () => {
  // Both are resolved from the package root, where the suite runs.
  const REACT = path.resolve("../../react/dataviews");
  const OWN = path.resolve(".");
  let reacts: readonly StoryIndexEntry[];
  let own: readonly StoryIndexEntry[];

  beforeAll(async () => {
    [reacts, own] = await Promise.all([
      readStoryIndex(REACT),
      readStoryIndex(OWN),
    ]);
  }, 60_000);

  it("has React's ids, titles and names, in React's order", () => {
    const spell = ({ title, name, id }: StoryIndexEntry) =>
      `${title}: ${name} (${id})`;
    expect(reacts.length).toBeGreaterThan(0);
    expect(own.map(spell)).toEqual(reacts.map(spell));
  });

  it("starts each story with React's args, but for the listed differences", () => {
    const reactsNames = listArgNames(REACT, reacts);
    const ownNames = listArgNames(OWN, own);
    const found = Object.entries(reactsNames)
      .map(([id, names]) => [id, listDifferences(names, ownNames[id] ?? [])])
      .filter(([, names]) => names?.length !== 0);
    expect(Object.fromEntries(found)).toEqual(listAccepted(own));
  });
});
