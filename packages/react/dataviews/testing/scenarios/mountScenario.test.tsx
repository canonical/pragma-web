import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { installFakeClock } from "@canonical/dataviews-core/testing";
import { act } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import mountScenario from "./mountScenario.js";

type Setup = Parameters<typeof mountScenario>[0];

const MACHINES: Setup["provider"]["collection"] = createCollection({
  identify: ({ id }) => String(id),
  fields: [{ field: "name", kind: "text" }],
});

const TABLE = {
  part: "Table",
  id: "t",
  label: "Machines",
  columns: [{ id: "name", header: "Name", sortable: true, rowHeader: true }],
};

/** Mount parts over the machines, disposed as the test ends. */
const mount = (setup: Partial<Setup>) => {
  installFakeClock("every");
  const provider: Setup["provider"] = createDataViewsProvider({
    collection: MACHINES,
    source: createArraySource({
      rows: [{ id: "m-1", name: "alpha" }],
      collection: MACHINES,
      searchFields: ["name"],
    }),
  });
  const driver = mountScenario({
    provider,
    parts: [TABLE],
    messages: {},
    scripts: true,
    ...setup,
  });
  onTestFinished(driver.dispose);
  return { driver, provider };
};

describe("mountScenario", () => {
  it("draws each part from its data, with the words given", () => {
    const { driver, provider } = mount({
      parts: [
        { ...TABLE, settings: true, selectable: true },
        { part: "Search" },
        { part: "ActionBar", actions: ["Archive"] },
      ],
      messages: { search: "Find" },
    });
    act(() => provider.store.visit.selection.set(["m-1"]));
    expect(driver.list("table")).toMatchObject([{ name: "Machines" }]);
    expect(driver.list("searchbox")).toMatchObject([{ name: "Find" }]);
    const buttons = driver.list("button").map(({ name }) => name);
    expect(buttons).toContain("Table settings");
    expect(buttons).toContain("Archive");
  });

  it("runs no script over the server's page until it is hydrated", async () => {
    const { driver } = mount({ scripts: false });
    expect(driver.list("button")).toEqual([]);
    driver.hydrate();
    await driver.settle();
    expect(driver.list("button")).not.toEqual([]);
  });

  it("fails where hydration finds another page", () => {
    const { driver } = mount({ scripts: false });
    const heading = document.querySelector("th");
    if (heading === null) throw new Error("expected a heading");
    heading.textContent = "Other";
    expect(driver.hydrate).toThrow(/[Hh]ydrat/);
  });

  it("fails where hydration finds another attribute", () => {
    const { driver } = mount({ scripts: false });
    document.querySelector("table")?.setAttribute("aria-label", "Other");
    expect(driver.hydrate).toThrow("Other");
  });

  it("leaves nothing behind where a part refuses its provider", () => {
    const provider: Setup["provider"] = createDataViewsProvider({
      collection: MACHINES,
      source: createArraySource({ rows: [], collection: MACHINES }),
    });
    expect(() => mount({ provider, parts: [{ part: "Search" }] })).toThrow(
      "requires a source that declares search",
    );
    expect(document.body).toBeEmptyDOMElement();
  });

  it("fails over a part React does not have", () => {
    const observer = vi.spyOn(console, "error").mockReturnValue();
    onTestFinished(() => observer.mockRestore());
    expect(() => mount({ parts: [{ part: "Chart" }] })).toThrow(
      "no part Chart in React",
    );
  });
});
