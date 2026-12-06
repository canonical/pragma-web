import { render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import {
  DefinitionsSite,
  fetchOntologies,
} from "../../../../../../testing/definitionsSite.js";
import type { Ontologies } from "../../../../types.js";
import DefinitionsTree from "./DefinitionsTree.js";

let ontologies: Ontologies;

beforeAll(async () => {
  ontologies = await fetchOntologies();
});

const draw = (given: Ontologies, term = "") =>
  render(
    <DefinitionsSite>
      <DefinitionsTree
        className="extra"
        name="definitions"
        ontologies={given}
        term={term}
      />
    </DefinitionsSite>,
  );

describe("DefinitionsTree", () => {
  it("draws each ontology's classes under their superclass, then its properties", async () => {
    draw(ontologies);

    const tree = await screen.findByRole("navigation", { name: "Terms" });
    const block = within(tree)
      .getByRole("link", { name: "UIBlock" })
      .closest("li");

    expect(tree).toHaveClass("prism-definitions-tree", "extra");
    expect(block?.textContent).toContain("Component");
    expect(block?.textContent).toContain("Subcomponent");
    expect(within(tree).getByText("Properties")).toBeTruthy();
    expect(within(tree).getByRole("link", { name: "tier" })).toHaveAttribute(
      "href",
      "/definitions/https%3A%2F%2Fds.canonical.com%2Ftier",
    );
    // A property with no label is named by its IRI.
    expect(
      within(tree).getByRole("link", {
        name: "https://ds.canonical.com/anatomy",
      }),
    ).toBeTruthy();
  });

  it("names an ontology with no label by its prefix", async () => {
    draw(ontologies);

    expect(await screen.findByRole("heading", { name: "ex" })).toBeTruthy();
  });

  it("marks the class on show by its compact name or IRI, and the property by its IRI", async () => {
    const { unmount } = draw(ontologies, "ds:Tier");

    expect(await screen.findByRole("link", { name: "Tier" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    unmount();
    draw(ontologies, "https://ds.canonical.com/tier");
    expect(await screen.findByRole("link", { name: "tier" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("draws every class of a cycle of superclasses once, the cycle broken at its least IRI", async () => {
    const klass = (uri: string, superclass: string | null) => ({
      uri,
      _meta: { curie: `ex:${uri.slice(-1)}`, title: uri.slice(-1) },
      isAbstract: false,
      superclass: superclass ? { uri: superclass } : null,
    });
    const cyclic = [
      {
        prefix: "ex",
        namespace: "https://example.com/",
        label: "Cycles",
        classes: [
          klass("https://example.com/B", "https://example.com/A"),
          klass("https://example.com/A", "https://example.com/B"),
          klass("https://example.com/C", "https://example.com/A"),
        ],
        properties: [],
      },
    ] as unknown as Ontologies;

    draw(cyclic);

    const tree = await screen.findByRole("navigation", { name: "Terms" });
    const a = within(tree).getByRole("link", { name: "A" }).closest("li");

    expect(
      within(tree)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["A", "B", "C"]);
    expect(a?.textContent).toBe("ABC");
  });

  it("draws an ontology with neither classes nor properties as its heading alone", async () => {
    draw([
      {
        prefix: "empty",
        namespace: "https://example.com/empty/",
        label: null,
        classes: [],
        properties: [],
      },
    ] as unknown as Ontologies);

    const tree = await screen.findByRole("navigation", { name: "Terms" });

    expect(tree.textContent).toBe("empty");
  });
});
