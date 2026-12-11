import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import DefinitionsOverview from "./DefinitionsOverview.js";

// The browser could not load the canvas's chunk, React Flow with it.
vi.mock("./common/OverviewCanvas/OverviewCanvas.js", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

describe("DefinitionsOverview when its drawing library does not load", () => {
  it("says the overview could not be drawn, not that the graph did not answer, and points to the tree", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <DefinitionsSite url="/definitions/overview">
        <DefinitionsOverview label="Definitions" name="definitions" />
      </DefinitionsSite>,
    );

    const status = await screen.findByRole("status");

    expect(status).toHaveTextContent(
      "The overview could not be drawn: its drawing library did not load.",
    );
    expect(status).not.toHaveTextContent("The graph did not answer.");
    expect(
      screen.getByRole("link", { name: "tree of Definitions" }),
    ).toHaveAttribute("href", "/definitions");
    error.mockRestore();
  });
});
