import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  createTestEnvironment,
  GraphSite,
} from "../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../testing/lensSite.js";
import {
  type PrismEntityListQuery,
  prismEntityListQuery,
} from "../../../graphql/index.js";
import { warmQuery } from "../../../warmQuery/index.js";
import entityLens from "../../entityLens.js";
import readPageVariables from "../../readPageVariables.js";
import EntityList from "./EntityList.js";

function renderList(classId: string) {
  render(
    <GraphSite routes={lensRoutes} url="/components">
      <EntityList
        className="extra"
        classId={classId}
        label="Things"
        name="components"
        search={{ after: undefined, before: undefined }}
      />
    </GraphSite>,
  );
}

describe("EntityList", () => {
  it("is a section named by its heading, with the props it is given", async () => {
    renderList("https://ds.canonical.com/Component");

    const list = screen.getByRole("region", { name: "Things" });

    expect(list).toHaveClass("prism-entity-list", "extra");
    expect(
      await screen.findByText(
        "This page lists 2 of the 2 things of this class.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("says when the class has one thing", async () => {
    renderList("ds:Token");

    expect(await screen.findByText("The class has one thing.")).toBeTruthy();
  });

  it("refuses a class two lenses claim, one by its IRI and one by its compact name", async () => {
    const environment = createTestEnvironment();
    const routes = {
      ...lensRoutes,
      ...entityLens({
        name: "again",
        url: "/again",
        class: "ds:Component",
        lens: { label: "Again", order: 9 },
      }),
    };

    await warmQuery<PrismEntityListQuery>(
      environment,
      prismEntityListQuery,
      readPageVariables("https://ds.canonical.com/Component", {
        after: undefined,
        before: undefined,
      }),
    );

    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() =>
      render(
        <GraphSite environment={environment} routes={routes} url="/components">
          <EntityList
            classId="https://ds.canonical.com/Component"
            label="Things"
            name="components"
            search={{ after: undefined, before: undefined }}
          />
        </GraphSite>,
      ),
    ).toThrow(
      'class "ds:Component" is claimed by both "again:facts" and "components:facts"',
    );
    error.mockRestore();
  });
});
