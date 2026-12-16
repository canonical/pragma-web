import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import TermTarget from "./TermTarget.js";

const termKeys = new Map([["https://ds.canonical.com/Tier", "ds:Tier"]]);

describe("TermTarget", () => {
  it("links to a class the graph has loaded, by its compact name", async () => {
    render(
      <DefinitionsSite>
        <TermTarget
          data-testid="target"
          name="definitions"
          termKeys={termKeys}
          uri="https://ds.canonical.com/Tier"
        />
      </DefinitionsSite>,
    );

    expect(
      await screen.findByRole("link", { name: "ds:Tier" }),
    ).toHaveAttribute("href", "/definitions/ds%3ATier");
    expect(screen.getByTestId("target").tagName).toBe("SPAN");
  });

  it("shows anything else by its IRI", async () => {
    render(
      <DefinitionsSite>
        <TermTarget
          name="definitions"
          termKeys={termKeys}
          uri="http://www.w3.org/2001/XMLSchema#string"
        />
      </DefinitionsSite>,
    );

    const iri = await screen.findByText(
      "http://www.w3.org/2001/XMLSchema#string",
    );

    expect(iri.tagName).toBe("CODE");
    expect(screen.queryByRole("link")).toBeNull();
  });
});
