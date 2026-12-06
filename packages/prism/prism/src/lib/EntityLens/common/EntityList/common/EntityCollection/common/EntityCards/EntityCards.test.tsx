import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { DataViews } from "@canonical/dataviews-react";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderThing } from "../../../../../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../../../../../testing/lensSite.js";
import entities from "../../../../../../entities.js";
import EntityCards from "./EntityCards.js";

const button = "https://ds.canonical.com/Button";

describe("EntityCards", () => {
  it("draws a card per row, in a list with the props it is given", async () => {
    await renderThing(
      button,
      (node) => {
        const provider = createDataViewsProvider({
          collection: entities,
          source: createArraySource({
            collection: entities,
            rows: [
              { uri: button, label: "Button", category: "", status: "", node },
            ],
          }),
        });

        provider.refresh();

        return (
          <DataViews provider={provider}>
            <EntityCards className="extra" label="Components" />
          </DataViews>
        );
      },
      { routes: lensRoutes, url: "/components" },
    );

    const list = screen.getByRole("list", { name: "Components" });

    expect(list).toHaveClass("prism-entity-cards", "extra");
    expect(list.querySelectorAll("li")).toHaveLength(1);
    expect(list.textContent).toContain("Button");
  });
});
