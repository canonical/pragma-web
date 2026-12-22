import {
  createArraySource,
  createDataViewsProvider,
  createMemoryLocation,
} from "@canonical/dataviews-core";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import App from "./App.svelte";
import records from "./blocks.json" with { type: "json" };
import { type Block, blocks } from "./collection.js";
import Parts from "./Parts.fixtures.svelte";

const setUp = (href = "/?size=10") => {
  const location = createMemoryLocation({ href });
  const provider = createDataViewsProvider({
    collection: blocks,
    source: createArraySource({
      collection: blocks,
      rows: records as unknown as readonly Block[],
    }),
    location,
    facets: ["kind", "tier"],
  });
  return { location, provider };
};

describe("App", () => {
  it("orders by a header, then removes the order at the third click", async () => {
    const { location, provider } = setUp();
    const screen = await render(App, { provider, control: "checkboxes" });
    const header = screen.getByRole("button", { name: "Name" });
    await header.click();
    expect(location.read().get("sort")).toBe("name__asc");
    await header.click();
    expect(location.read().get("sort")).toBe("name__desc");
    await header.click();
    expect(location.read().get("sort")).toBeNull();
  });

  it("lets a leaving row go without asking for its scope", async () => {
    const { provider } = setUp("/?kind=group&size=10");
    const screen = await render(App, { provider, control: "checkboxes" });
    provider.navigateWindow({ page: 1, size: 25, cursor: null });
    flushSync();
    provider.clear(["filter"]);
    flushSync();
    expect(screen.container.querySelectorAll("tbody tr")).toHaveLength(25);
  });

  it("says why there are no rows", async () => {
    const { provider } = setUp("/?name__contains=zzz");
    const screen = await render(App, { provider, control: "checkboxes" });
    await expect
      .element(screen.getByText("No rows match this query."))
      .toBeInTheDocument();
  });
});

describe("a part of the application's own", () => {
  it("edits a text filter through a function binding, on the two helpers", async () => {
    const { location, provider } = setUp();
    const screen = await render(Parts, { provider });
    const input = screen.getByRole("textbox", { name: "Name contains" });
    await input.fill("button");
    expect(location.read().get("name__contains")).toBe("button");
    provider.clear(["filter"]);
    await expect.element(input).toHaveValue("");
  });
});
