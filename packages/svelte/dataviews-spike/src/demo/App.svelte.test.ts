import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
} from "@canonical/dataviews-core";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import App from "./App.svelte";
import Bar from "./Bar.fixtures.svelte";
import Filters from "./Filters.fixtures.svelte";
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

describe("the query bar and the table, in a browser", () => {
  it("builds a clause by keys, edits it and removes it", async () => {
    await page.viewport(1200, 800);
    const { navigation, provider } = setUp();
    const screen = await render(Bar, { provider });
    await screen.getByRole("combobox", { name: "Filter items" }).click();
    await userEvent.keyboard("kind{Enter}{Enter}");
    await expect
      .element(screen.getByRole("combobox", { name: "Value for kind" }))
      .toHaveFocus();
    await userEvent.keyboard("group{Enter}{Enter}");
    expect(navigation.read().get("kind")).toBe("group");
    await screen.getByRole("button", { name: "group", exact: true }).click();
    await expect
      .element(screen.getByRole("combobox", { name: "Value for kind" }))
      .toHaveFocus();
    await userEvent.keyboard("{Escape}{Escape}");
    await screen.getByRole("button", { name: /^Remove kind/ }).click();
    expect(navigation.read().get("kind")).toBeNull();
  });

  it("gives a menu's trigger the focus back where its column moved", async () => {
    const { provider } = setUp();
    const screen = await render(Bar, { provider });
    const trigger = screen.getByRole("button", {
      name: "Column options for Tier",
    });
    await trigger.click();
    await screen.getByRole("menuitem", { name: "Move column left" }).click();
    await expect.element(trigger).toHaveFocus();
  });

  it("resizes a column by keys", async () => {
    const { provider } = setUp();
    const screen = await render(Bar, { provider });
    const handle = screen.getByRole("separator", { name: "Kind" });
    const read = () => Number(handle.element().getAttribute("aria-valuenow"));
    const before = read();
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(read).toBeGreaterThan(before);
  });
});

describe("the filters form, in a browser", () => {
  it("keeps how a text matches, and its focus, over another provider", async () => {
    const screen = await render(Filters, {
      provider: setUp().provider,
      primary: ["kind"],
    });
    await screen.getByText("More filters").click();
    const match = screen.getByRole("combobox").first();
    (match.element() as HTMLElement).focus();
    const before = match.element();
    await screen.rerender({ provider: setUp().provider });
    expect(screen.container.querySelector("details")?.open).toBe(true);
    expect(before.isConnected).toBe(true);
    await expect.element(match).toHaveFocus();
  });
});

describe("the narrow bar, in a browser", () => {
  it("gives the summary its focus back, and the entry once widened", async () => {
    await page.viewport(400, 800);
    const { provider } = setUp("kind=group&size=10");
    const screen = await render(Bar, { provider });
    const summary = screen.getByRole("button", { name: "Filters, 1 applied" });
    await expect
      .element(screen.getByRole("combobox", { name: "Search items" }))
      .toBeInTheDocument();
    await summary.click();
    await screen.getByRole("button", { name: "Close filters" }).click();
    await expect.element(summary).toHaveFocus();
    await summary.click();
    await page.viewport(1200, 800);
    await expect
      .element(screen.getByRole("combobox", { name: "Filter items" }))
      .toHaveFocus();
  });
});
