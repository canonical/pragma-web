import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { listStoryIds } from "../../../testing/index.js";

/** The ids of the prototype renderers' stories and pages: cards and charts. */
const PROTOTYPE_RENDERER =
  /^patterns-dataviews-renderers-(datacards|datachart|datachartwithtable)--/;

/**
 * React's stories of the prototype renderers whose twins wait, each for what
 * this package's Storybook does not have yet.
 */
const WAITING = [
  // A REST endpoint served to the stories, and a source that reads it.
  "patterns-dataviews-renderers-datacards--rest-backed",
  // The sort panel, which is declared and not drawn.
  "patterns-dataviews-renderers-datacards--sorted-and-paged",
  // A REST endpoint served to the stories, and a source that reads it.
  "patterns-dataviews-renderers-datachart--counts-rest-backed",
  "patterns-dataviews-renderers-datachart--range-rest-backed",
];

/**
 * React's written pages of the same parts. A page is no story: no drawn part
 * of this package twins one, and neither do the prototypes.
 */
const WRITTEN_PAGES = [
  "patterns-dataviews-renderers-datacards--recipes",
  "patterns-dataviews-renderers-datachart--recipes",
  "patterns-dataviews-renderers-datachartwithtable--recipes",
];

describe("every story is one of React's", () => {
  let reacts: readonly string[] = [];
  let own: readonly string[] = [];
  beforeAll(() => {
    // Both are resolved from the package root, where the suite runs.
    reacts = listStoryIds(path.resolve("../../react/dataviews"));
    own = listStoryIds(path.resolve("."));
  }, 120_000);

  it("lists no story or page that React's Storybook lacks", () => {
    const known = new Set(reacts);

    expect(known.size).toBeGreaterThan(0);
    expect(own.filter((id) => !known.has(id))).toEqual([]);
  });

  it("twins every story of React's prototype renderers, but those that wait", () => {
    const drawn = new Set(own);
    const missing = reacts.filter(
      (id) => PROTOTYPE_RENDERER.test(id) && !drawn.has(id),
    );

    // React's 21 stories, the three pages Storybook writes from them, and
    // its three written pages.
    expect(reacts.filter((id) => PROTOTYPE_RENDERER.test(id))).toHaveLength(27);
    // A twin that is missing fails here, and so does a story that waits no
    // longer and was not struck off the list.
    expect(missing).toEqual([...WAITING, ...WRITTEN_PAGES].sort());
  });
});
