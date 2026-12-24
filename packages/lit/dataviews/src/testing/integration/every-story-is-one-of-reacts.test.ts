import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { listStoryIds } from "../../../testing/index.js";

/**
 * The titles whose every story is drawn here, as the start of their ids. A
 * title joins as its part is drawn whole.
 */
const WHOLE = [
  "documentation-data-sources-",
  "documentation-guides-composition--",
  "documentation-messages-and-internationalization--",
  "subcomponents-",
  "components-",
  "groups-",
  "patterns-dataviews--",
  "patterns-dataviews-controls-querybar",
  "patterns-dataviews-controls-filters--",
  "patterns-dataviews-controls-search--",
  "patterns-dataviews-controls-sortpanel--",
  "patterns-dataviews-controls-pagination--",
  "patterns-dataviews-controls-actionbar--",
  "patterns-dataviews-controls-savedviews--",
  "patterns-dataviews-renderers-datatable",
];

describe("every story is one of React's", () => {
  let reacts: readonly string[];
  let own: readonly string[];

  beforeAll(() => {
    // Both are resolved from the package root, where the suite runs.
    reacts = listStoryIds(path.resolve("../../react/dataviews"));
    own = listStoryIds(path.resolve("."));
  }, 60_000);

  it("lists no story or page that React's Storybook lacks", () => {
    const known = new Set(reacts);

    expect(reacts.length).toBeGreaterThan(0);
    expect(own.filter((id) => !known.has(id))).toEqual([]);
  });

  it("lists every story and page React's Storybook has under the titles drawn whole", () => {
    const drawn = new Set(own);

    expect(
      reacts.filter(
        (id) => WHOLE.some((title) => id.startsWith(title)) && !drawn.has(id),
      ),
    ).toEqual([]);
  });
});
