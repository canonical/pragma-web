import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createOntologiesEnvironment,
  DefinitionsSite,
} from "../../../../testing/definitionsSite.js";
import DefinitionsFrame from "./DefinitionsFrame.js";

describe("DefinitionsFrame", () => {
  it("draws the tree of terms beside the page, with the frame's own props", async () => {
    render(
      <DefinitionsSite url="/definitions/ds:Tier">
        <DefinitionsFrame
          className="extra"
          data-testid="frame"
          name="definitions"
        >
          <p>The page</p>
        </DefinitionsFrame>
      </DefinitionsSite>,
    );

    expect(
      await screen.findByRole("navigation", { name: "Terms" }),
    ).toBeTruthy();
    expect(screen.getByText("The page")).toBeTruthy();
    expect(screen.getByTestId("frame")).toHaveClass(
      "prism-definitions-frame",
      "extra",
    );
    // The term in the address is the one the tree marks.
    expect(
      await screen.findByRole("link", { current: "page" }),
    ).toHaveTextContent("Tier");
  });

  it("says so when the graph has loaded no ontology", async () => {
    render(
      <DefinitionsSite environment={createOntologiesEnvironment([])}>
        <DefinitionsFrame name="definitions">
          <p>The page</p>
        </DefinitionsFrame>
      </DefinitionsSite>,
    );

    expect(
      await screen.findByText("The graph has loaded no ontology."),
    ).toBeTruthy();
  });
});
