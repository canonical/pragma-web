import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import TermPage from "./TermPage.js";

const draw = (term: string) =>
  render(
    <DefinitionsSite>
      <TermPage name="definitions" term={term} />
    </DefinitionsSite>,
  );

describe("TermPage", () => {
  it("draws a class's inspector and its neighbourhood", async () => {
    draw("ds:Component");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Component" }),
    ).toBeTruthy();
    expect(screen.getByRole("region", { name: "Neighbourhood" })).toBeTruthy();
  });

  it("draws a property's inspector", async () => {
    draw("https://ds.canonical.com/tier");

    expect(
      await screen.findByText("The tier a component belongs to."),
    ).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Neighbourhood" })).toBeNull();
  });

  it("says when the graph has no such term", async () => {
    draw("ds:Nothing");

    expect(await screen.findByRole("status")).toHaveTextContent(
      "The graph has no class or property ds:Nothing.",
    );
  });
});
