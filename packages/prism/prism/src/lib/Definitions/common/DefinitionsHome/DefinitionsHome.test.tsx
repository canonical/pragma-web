import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import DefinitionsHome from "./DefinitionsHome.js";

describe("DefinitionsHome", () => {
  it("names the lens and links to its overview, with the section's own props", async () => {
    render(
      <DefinitionsSite>
        <DefinitionsHome
          className="extra"
          data-testid="home"
          label="Definitions"
          name="definitions"
        />
      </DefinitionsSite>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Definitions" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "overview" })).toHaveAttribute(
      "href",
      "/definitions/overview",
    );
    expect(screen.getByTestId("home")).toHaveClass(
      "prism-definitions-home",
      "extra",
    );
  });
});
