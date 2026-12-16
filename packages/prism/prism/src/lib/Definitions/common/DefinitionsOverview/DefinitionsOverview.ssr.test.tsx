import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import DefinitionsOverview from "./DefinitionsOverview.js";

describe("DefinitionsOverview on the server", () => {
  it("points to the tree, which holds every class, and draws no canvas", () => {
    const html = renderToString(
      <DefinitionsSite url="/definitions/overview">
        <DefinitionsOverview label="Definitions" name="definitions" />
      </DefinitionsSite>,
    );

    expect(html).toContain("The overview is drawn in the browser.");
    expect(html).toContain('href="/definitions"');
    expect(html).not.toContain("react-flow");
  });
});
