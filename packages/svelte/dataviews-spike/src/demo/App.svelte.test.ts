import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
} from "@canonical/dataviews-core";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import App from "./App.svelte";
import records from "./blocks.json" with { type: "json" };
import { type Block, blocks } from "./collection.js";
import Parts from "./Parts.fixtures.svelte";

const setUp = (params = "size=10") => {
  const navigation = createMemoryNavigation({ params });
  const provider = createDataViewsProvider({
    collection: blocks,
    source: createArraySource({
      collection: blocks,
      rows: records as unknown as readonly Block[],
    }),
    navigation,
    facets: ["kind", "tier"],
  });
  return { navigation, provider };
};

describe("App", () => {
  it("orders by a header, then removes the order at the third click", async () => {
    const { navigation, provider } = setUp();
    const screen = await render(App, { provider });
    const header = screen.getByRole("button", { name: "Name", exact: true });
    await header.click();
    expect(navigation.read().get("sort")).toBe("name__asc");
    await header.click();
    expect(navigation.read().get("sort")).toBe("name__desc");
    await header.click();
    expect(navigation.read().get("sort")).toBeNull();
  });

  it("lets a leaving row go without asking for its scope", async () => {
    const { provider } = setUp("kind=group&size=10");
    const screen = await render(App, { provider });
    provider.store.query.navigateWindow({ page: 1, size: 25, cursor: null });
    flushSync();
    provider.store.query.clear(["filter"]);
    flushSync();
    expect(screen.container.querySelectorAll("tbody tr")).toHaveLength(25);
  });

  it("says why there are no rows", async () => {
    const { provider } = setUp("name__contains=zzz");
    const screen = await render(App, { provider });
    await expect
      .element(screen.getByRole("cell").getByRole("status"))
      .toHaveTextContent("No items match this query.");
  });
});

describe("a part of the application's own", () => {
  it("edits a text filter through a function binding, on the two helpers", async () => {
    const { navigation, provider } = setUp();
    const screen = await render(Parts, { provider });
    const input = screen.getByRole("textbox", { name: "Name contains" });
    await input.fill("button");
    expect(navigation.read().get("name__contains")).toBe("button");
    provider.store.query.clear(["filter"]);
    await expect.element(input).toHaveValue("");
  });
});
