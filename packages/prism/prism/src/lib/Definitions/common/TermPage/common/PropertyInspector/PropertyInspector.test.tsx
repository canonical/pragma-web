import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  DefinitionsSite,
  fetchTerm,
} from "../../../../../../testing/definitionsSite.js";
import type { TermProperty } from "../../../../types.js";
import PropertyInspector from "./PropertyInspector.js";

const termKeys = new Map([
  ["https://ds.canonical.com/Tier", "ds:Tier"],
  ["https://ds.canonical.com/Component", "ds:Component"],
]);

async function drawProperty(
  term: string,
  change = (given: TermProperty) => given,
) {
  const { ontologyProperty } = await fetchTerm(term);

  if (!ontologyProperty) throw new Error(`No property ${term}`);
  render(
    <DefinitionsSite>
      <PropertyInspector
        className="extra"
        data-testid="inspector"
        name="definitions"
        term={change(ontologyProperty)}
        termKeys={termKeys}
      />
    </DefinitionsSite>,
  );
}

describe("PropertyInspector", () => {
  it("draws the property's text, kind, domain and range, with the article's own props", async () => {
    await drawProperty("https://ds.canonical.com/tier");

    expect(
      await screen.findByRole("heading", { level: 1, name: "tier" }),
    ).toBeTruthy();
    expect(screen.getByText("The tier a component belongs to.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "ds:Component" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "ds:Tier" })).toBeTruthy();
    expect(screen.getByText("object")).toBeTruthy();
    expect(screen.getByText("Yes")).toBeTruthy();
    expect(screen.queryByText("Inverse")).toBeNull();
    expect(screen.getByTestId("inspector")).toHaveClass(
      "prism-property-inspector",
      "extra",
    );
  });

  it("names a property with no label by its IRI and says when it has no definition", async () => {
    await drawProperty("https://ds.canonical.com/anatomy");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "https://ds.canonical.com/anatomy",
      }),
    ).toBeTruthy();
    expect(screen.getByText("The graph records no definition.")).toBeTruthy();
    expect(screen.getByText("No")).toBeTruthy();
  });

  it("says a property with no domain applies to any class, and links to its inverse", async () => {
    await drawProperty("https://ds.canonical.com/tier", (term) => ({
      ...term,
      domain: null,
      inverse: { uri: "https://ds.canonical.com/hasMember", label: null },
    }));

    expect(await screen.findByText("Any")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "https://ds.canonical.com/hasMember" }),
    ).toHaveAttribute(
      "href",
      "/definitions/https%3A%2F%2Fds.canonical.com%2FhasMember",
    );
  });

  it("names the inverse by its label when it has one", async () => {
    await drawProperty("https://ds.canonical.com/tier", (term) => ({
      ...term,
      inverse: {
        uri: "https://ds.canonical.com/hasMember",
        label: "has member",
      },
    }));

    expect(
      await screen.findByRole("link", { name: "has member" }),
    ).toBeTruthy();
  });
});
