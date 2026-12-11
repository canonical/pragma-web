import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GraphSite } from "../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../testing/lensSite.js";
import EntityFacts from "./EntityFacts.js";

function renderFacts(uri: string) {
  render(
    <GraphSite routes={lensRoutes} url="/notes">
      <EntityFacts className="extra" data-testid="facts" uri={uri} />
    </GraphSite>,
  );
}

describe("EntityFacts", () => {
  it("lists a thing's facts by name, on its root with the props it is given", async () => {
    renderFacts("https://ds.canonical.com/Button");

    expect(await screen.findByText("tier")).toBeTruthy();
    expect(screen.getByTestId("facts")).toHaveClass(
      "prism-entity-facts",
      "extra",
    );
  });

  it("says when a thing has no facts", async () => {
    renderFacts("https://example.com/bare");

    expect(
      await screen.findByText("The graph records no facts about this thing."),
    ).toBeTruthy();
  });

  it("says the same of an address the graph does not have", async () => {
    renderFacts("https://example.com/none");

    expect(
      await screen.findByText("The graph records no facts about this thing."),
    ).toBeTruthy();
  });
});
