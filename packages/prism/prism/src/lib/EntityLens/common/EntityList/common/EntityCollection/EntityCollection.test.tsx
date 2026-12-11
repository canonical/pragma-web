import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderThing } from "../../../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../../../testing/lensSite.js";
import EntityCollection from "./EntityCollection.js";

const button = "https://ds.canonical.com/Button";

function renderCollection() {
  return renderThing(
    button,
    (node) => (
      <EntityCollection
        className="extra"
        data-testid="collection"
        label="Components"
        rows={[
          {
            uri: button,
            label: "Button",
            category: "Component",
            status: "Documented",
            node,
          },
        ]}
      />
    ),
    { routes: lensRoutes, url: "/components" },
  );
}

describe("EntityCollection", () => {
  it("draws the page's rows as a table, with no search, sort or paging, on its root with its props", async () => {
    await renderCollection();

    const table = screen.getByRole("table", { name: "Components" });

    expect(table.textContent).toContain("Documented");
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /sort/i })).toBeNull();
    expect(screen.getByTestId("collection")).toHaveClass(
      "prism-entity-collection",
      "extra",
    );
  });

  it("switches between the table and the cards once scripts run", async () => {
    await renderCollection();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    });

    expect(screen.getByRole("list", { name: "Components" })).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
