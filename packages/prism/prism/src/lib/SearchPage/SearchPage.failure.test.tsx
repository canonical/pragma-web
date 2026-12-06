import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment, GraphSite } from "../../testing/graph/index.js";
import { lenses } from "../../testing/siteRoutes.js";
import { CommandPalette } from "../CommandPalette/index.js";
import SearchPage from "./SearchPage.js";

const failing = () =>
  createTestEnvironment({
    hold: () => Promise.reject(new Error("the graph is down")),
  });

describe("a search that fails", () => {
  it("says so on the search page, and the rest of the page stays", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <GraphSite environment={failing()} url="/search?q=button">
        <SearchPage graph items={lenses} />
      </GraphSite>,
    );

    expect(await screen.findByText("Search is unavailable.")).toBeTruthy();
    expect(screen.getByRole("searchbox")).toHaveValue("button");
    expect(screen.getByText("0 lenses match “button”")).toBeTruthy();
    error.mockRestore();
  });

  it("lists no things in the palette, and its lenses still work", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <GraphSite environment={failing()}>
        <CommandPalette
          graph
          items={lenses as never}
          search={"search" as never}
        />
      </GraphSite>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Search" }));
    const combobox = screen.getByRole("combobox");
    fireEvent.change(combobox, { target: { value: "co" } });

    await waitFor(() => {
      expect(error).toHaveBeenCalled();
    });
    expect(
      screen
        .getAllByRole("option", { hidden: true })
        .map((option) => option.textContent),
    ).toEqual(["Components", "Code standards"]);
    error.mockRestore();
  });
});

describe("without graph", () => {
  it("sends no query from the palette or the search page", async () => {
    const hold = vi.fn(() => Promise.resolve());

    render(
      <GraphSite
        environment={createTestEnvironment({ hold })}
        url="/search?q=button"
      >
        <CommandPalette items={lenses as never} search={"search" as never} />
        <SearchPage items={lenses} />
      </GraphSite>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Search" }));
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "button" },
    });
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(hold).not.toHaveBeenCalled();
    expect(screen.queryByText(/things? match/)).toBeNull();
  });
});
