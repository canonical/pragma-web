import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GraphSite } from "../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../testing/lensSite.js";
import EntityArticle from "./EntityArticle.js";

const NO_TEXT =
  "The graph records no text for this thing beyond its description.";

function renderArticle(uri: string) {
  render(
    <GraphSite routes={lensRoutes} url="/notes">
      <EntityArticle className="extra" data-testid="article" uri={uri} />
    </GraphSite>,
  );
}

describe("EntityArticle", () => {
  it("says when the definition only repeats the description, on its root with the props it is given", async () => {
    renderArticle("https://ds.canonical.com/Button");

    expect(await screen.findByText(NO_TEXT)).toBeTruthy();
    expect(screen.getByTestId("article")).toHaveClass(
      "prism-entity-article",
      "extra",
    );
  });

  it("draws a definition that says more than the description", async () => {
    renderArticle("https://ds.canonical.com/Link");

    expect(
      await screen.findByText(/it reads as part of the sentence/),
    ).toBeTruthy();
  });

  it("says the same of a thing with no definition", async () => {
    renderArticle("https://example.com/a");

    expect(await screen.findByText(NO_TEXT)).toBeTruthy();
  });

  it("says the same of an address the graph does not have", async () => {
    renderArticle("https://example.com/none");

    expect(await screen.findByText(NO_TEXT)).toBeTruthy();
  });
});
