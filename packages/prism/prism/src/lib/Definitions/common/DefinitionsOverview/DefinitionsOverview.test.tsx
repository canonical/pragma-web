import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createOntologiesEnvironment,
  DefinitionsSite,
} from "../../../../testing/definitionsSite.js";
import "../../../../testing/stubReactFlowGlobals.js";
import DefinitionsOverview from "./DefinitionsOverview.js";

describe("DefinitionsOverview", () => {
  it("draws every class on the canvas once scripts run, with the section's own props", async () => {
    render(
      <DefinitionsSite url="/definitions/overview">
        <DefinitionsOverview
          className="extra"
          label="Definitions"
          name="definitions"
        />
      </DefinitionsSite>,
    );

    const section = await screen.findByRole("region", { name: "Overview" });

    expect(section).toHaveClass("prism-definitions-overview", "extra");
    await waitFor(() =>
      expect(
        document.querySelector(
          '[data-id="https://ds.canonical.com/Component"]',
        ),
      ).toBeTruthy(),
    );
  });

  it("says so, with no canvas, when the graph has loaded no class", async () => {
    render(
      <DefinitionsSite
        environment={createOntologiesEnvironment([
          {
            prefix: "empty",
            namespace: "https://example.com/empty/",
            label: null,
            classes: [],
            properties: [],
          },
        ])}
        url="/definitions/overview"
      >
        <DefinitionsOverview label="Definitions" name="definitions" />
      </DefinitionsSite>,
    );

    expect(
      await screen.findByText(
        "The graph has loaded no class, so there is nothing to draw.",
      ),
    ).toBeTruthy();
    expect(document.querySelector(".react-flow")).toBeNull();
  });
});
