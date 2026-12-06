import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  button,
  createTestEnvironment,
  GraphSite,
} from "../../testing/graph/index.js";
import { lenses } from "../../testing/siteRoutes.js";
import { warmSearch } from "../search/index.js";
import SearchPage from "./SearchPage.js";

async function renderAt(url: string, { warm = true } = {}) {
  const environment = createTestEnvironment();
  const query = new URL(url, "http://localhost").searchParams.get("q") ?? "";

  if (warm) await warmSearch(environment, query);

  render(
    <GraphSite environment={environment} url={url}>
      <SearchPage graph items={lenses} />
    </GraphSite>,
  );
}

describe("SearchPage, finding things in the graph", () => {
  it("lists the things the warmed search found, each as a linked row", async () => {
    await renderAt("/search?q=Button");

    expect(
      screen.getByRole("searchbox", { name: "Search the site" }),
    ).toHaveValue("Button");
    expect(screen.getByText("2 things match “Button”")).toBeTruthy();
    const lists = screen.getAllByRole("list");
    const things = within(lists[1] as HTMLElement).getAllByRole("listitem");
    expect(things.map((thing) => thing.textContent)).toEqual([
      "Button Component Documented",
      "Button icon Subcomponent Draft",
    ]);
    expect(
      within(things[0] as HTMLElement)
        .getByRole("link", { name: "Button" })
        .getAttribute("href"),
    ).toBe(`/components/${encodeURIComponent(button.uri)}`);
  });

  it("fetches what was not warmed, and says so meanwhile", async () => {
    await renderAt("/search?q=colour", { warm: false });

    expect(screen.getByText("Searching…")).toBeTruthy();
    expect(await screen.findByText("1 thing matches “colour”")).toBeTruthy();
  });

  it("looks for nothing without a query", async () => {
    await renderAt("/search");

    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(screen.queryByText(/things? match/)).toBeNull();
  });
});
