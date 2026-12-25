// @vitest-environment jsdom
import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  barMachineCollection,
  barMachines,
} from "@canonical/dataviews-core/testing";
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { mountScenario, type ScenarioSetup } from "../../../testing/index.js";
import { FilterOptions } from "../../lib/component/FilterOptions/index.js";

/** Each element's text exactly as it is written, its spaces kept. */
const listTexts = (page: ParentNode, selector: string) =>
  Array.from(page.querySelectorAll(selector), (element) => element.textContent);

describe("a count stands apart from its word", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
    container.replaceChildren();
  });

  it("in a filter's words, as text, a link and a button", () => {
    const choice = { current: false, onselect: () => undefined };
    page = mount(FilterOptions, {
      target: container,
      props: {
        label: "Status",
        options: [
          { ...choice, value: "ready", label: "ready", count: "4" },
          { ...choice, value: "new", label: "new", count: "2", href: "?new" },
        ],
      },
    });
    expect(listTexts(container, "span.word")).toEqual(["ready, 4"]);
    expect(listTexts(container, "a.word")).toEqual(["new, 2"]);
    flushSync();
    expect(listTexts(container, "button.word")).toEqual(["ready, 4"]);
  });

  it("in a quick filter's choices", async () => {
    const provider = createDataViewsProvider({
      collection: barMachineCollection,
      source: createArraySource({
        collection: barMachineCollection,
        rows: barMachines,
      }),
      facets: ["status"],
    });
    const driver = await mountScenario({
      provider: provider as object as ScenarioSetup["provider"],
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "status", arrangement: "button" }],
        },
      ],
      messages: {},
      scripts: true,
    });
    try {
      expect(listTexts(document, ".option")).toContain("ready, 12");
    } finally {
      driver.dispose();
    }
  });
});
