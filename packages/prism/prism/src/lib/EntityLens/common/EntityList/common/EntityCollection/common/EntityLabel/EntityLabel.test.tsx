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
import EntityLabel from "./EntityLabel.js";

const button = "https://ds.canonical.com/Button";

describe("EntityLabel", () => {
  it("draws the row's thing as a chip linked to its page", async () => {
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
            <DataViews.DataTable
              columns={[{ id: "label", header: "Name", cell: EntityLabel }]}
              label="Components"
            />
          </DataViews>
        );
      },
      { routes: lensRoutes, url: "/components" },
    );

    expect(screen.getByRole("link", { name: "Button" })).toHaveAttribute(
      "href",
      `/components/${encodeURIComponent(button)}`,
    );
  });
});
