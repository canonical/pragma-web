import { createMemoryAdapter, createRouter } from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { lenses, siteRoutes } from "../../testing/siteRoutes.js";
import SearchPage from "./SearchPage.js";

function renderAt(url: string) {
  const router = createRouter(siteRoutes, {
    adapter: createMemoryAdapter(url),
  });

  render(
    <RouterProvider router={router}>
      <SearchPage items={lenses} />
    </RouterProvider>,
  );
}

describe("SearchPage", () => {
  it("lists the lenses matching the address's query, as links", () => {
    renderAt("/plain?q=CO%20st");

    expect(
      screen.getByRole("searchbox", { name: "Search the lenses" }),
    ).toHaveValue("CO st");
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 lens match “CO st”",
    );
    expect(
      screen.getByRole("link", { name: "Code standards" }).getAttribute("href"),
    ).toBe("/standards");
    expect(screen.queryByRole("link", { name: "Home" })).toBeNull();
  });

  it("lists every lens without a query, and sends a new one with a GET", () => {
    renderAt("/plain");

    expect(screen.getByRole("status")).toHaveTextContent("3 lenses");
    expect(screen.getAllByRole("link")).toHaveLength(3);

    const form = screen
      .getByRole("searchbox")
      .closest("form") as HTMLFormElement;
    expect(form.getAttribute("method")).toBe("get");
    expect(form.getAttribute("action")).toBe("/plain");
    expect(screen.getByRole("searchbox")).toHaveAttribute("name", "q");
  });
});
