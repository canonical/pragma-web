import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  DefinitionsSite,
  fetchTerm,
} from "../../../../../../testing/definitionsSite.js";
import type { TermClass } from "../../../../types.js";
import ClassInspector from "./ClassInspector.js";

const termKeys = new Map([["https://ds.canonical.com/Tier", "ds:Tier"]]);

async function drawClass(term: string, change = (given: TermClass) => given) {
  const { ontologyClass } = await fetchTerm(term);

  if (!ontologyClass) throw new Error(`No class ${term}`);
  render(
    <DefinitionsSite>
      <ClassInspector
        className="extra"
        data-testid="inspector"
        name="definitions"
        term={change(ontologyClass)}
        termKeys={termKeys}
      />
    </DefinitionsSite>,
  );
}

describe("ClassInspector", () => {
  it("draws the class's text, facts and properties, with the article's own props", async () => {
    await drawClass("ds:Component");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Component" }),
    ).toBeTruthy();
    expect(screen.getByText("It has an anatomy.")).toBeTruthy();
    expect(screen.getByTestId("inspector")).toHaveClass(
      "prism-class-inspector",
      "extra",
    );

    const table = screen.getByRole("table");

    expect(table.textContent).toContain("anatomies (inherited)");
    expect(within(table).getByRole("link", { name: "ds:Tier" })).toBeTruthy();
    expect(table.textContent).toContain(
      "http://www.w3.org/2001/XMLSchema#string",
    );
    expect(screen.getByRole("region", { name: "Properties" })).toBeTruthy();
  });

  it("says when the class has no definition and no properties, and marks it abstract", async () => {
    await drawClass("ds:Tier", (term) => ({ ...term, isAbstract: true }));

    expect(
      await screen.findByText("The graph records no definition."),
    ).toBeTruthy();
    expect(screen.getByText("The class has no properties.")).toBeTruthy();
    expect(screen.getByText("Yes")).toBeTruthy();
  });
});
