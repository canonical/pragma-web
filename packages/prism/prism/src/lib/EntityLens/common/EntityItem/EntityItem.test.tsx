import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GraphSite } from "../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../testing/lensSite.js";
import articleView from "../../articleView.js";
import factsView from "../../factsView.js";
import EntityItem from "./EntityItem.js";

describe("EntityItem", () => {
  it("draws the thing's header, the view on show and its own props", async () => {
    render(
      <GraphSite
        routes={lensRoutes}
        url={`/components/${encodeURIComponent("https://ds.canonical.com/Button")}`}
      >
        <EntityItem
          className="extra"
          data-testid="item"
          name="components"
          views={[["facts", factsView]]}
        >
          <p>The view</p>
        </EntityItem>
      </GraphSite>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Button" }),
    ).toBeTruthy();
    expect(screen.getByText("The view")).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Views" })).toBeNull();
    expect(screen.getByTestId("item")).toHaveClass(
      "prism-entity-item",
      "extra",
    );
  });

  it("names no thing outside a thing's route", async () => {
    render(
      <GraphSite routes={lensRoutes} url="/nowhere">
        <EntityItem
          name="notes"
          views={[
            ["facts", factsView],
            ["article", articleView],
          ]}
        >
          <p>The view</p>
        </EntityItem>
      </GraphSite>,
    );

    expect(
      await screen.findByText(/Nothing in the graph has the address/),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Facts" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
