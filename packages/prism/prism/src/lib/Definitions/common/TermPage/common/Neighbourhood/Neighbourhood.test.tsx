import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  DefinitionsSite,
  fetchOntologies,
  fetchTerm,
} from "../../../../../../testing/definitionsSite.js";
import readTermKey from "../../../../readTermKey.js";
import type { Ontologies, TermClass } from "../../../../types.js";
import Neighbourhood from "./Neighbourhood.js";

let ontologies: Ontologies;

beforeAll(async () => {
  ontologies = await fetchOntologies();
});

async function drawNeighbourhood(term: string, given = () => ontologies) {
  const { ontologyClass } = await fetchTerm(term);

  if (!ontologyClass) throw new Error(`No class ${term}`);
  render(
    <DefinitionsSite>
      <Neighbourhood
        className="extra"
        name="definitions"
        ontologies={given()}
        term={ontologyClass as TermClass}
        termKeys={readTermKey(given())}
      />
    </DefinitionsSite>,
  );

  return screen.findByRole("region", { name: "Neighbourhood" });
}

const twin = (local: string, label: string | null) => ({
  uri: `https://ds.canonical.com/${local}`,
  label,
  kind: "OBJECT",
  range: "https://ds.canonical.com/Tier",
  domain: { uri: "https://ds.canonical.com/Component" },
});
const doubled = () =>
  [
    {
      ...ontologies[0],
      properties: [
        twin("tierA", "tier"),
        twin("tierB", "tier"),
        twin("tierC", null),
        // A property of any class points from nowhere in particular.
        { ...twin("anyTier", "any tier"), domain: null },
      ],
    },
  ] as unknown as Ontologies;

describe("Neighbourhood", () => {
  it("draws the class it specialises and the classes its properties point to", async () => {
    const region = await drawNeighbourhood("ds:Component");

    expect(region).toHaveClass("prism-neighbourhood", "extra");
    expect(region.textContent).toContain("Broaderds:UIBlock");
    expect(region.textContent).toContain("NarrowerNone");
    expect(region.textContent).toContain("Points tods:Tier through tier");
  });

  it("draws the classes that specialise it and whose properties point to it", async () => {
    const block = await drawNeighbourhood("ds:UIBlock");

    expect(block.textContent).toContain("BroaderNone");
    expect(block.textContent).toContain("ds:Subcomponent");
  });

  it("draws what points to a class through which property", async () => {
    const tier = await drawNeighbourhood("ds:Tier");

    expect(tier.textContent).toContain(
      "Pointed to byds:Component through tier",
    );
  });

  it("keeps every neighbour apart when two properties share a label and a range", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const region = await drawNeighbourhood("ds:Component", doubled);

    expect(region.textContent).toContain(
      "ds:Tier through tierds:Tier through tierds:Tier through https://ds.canonical.com/tierC",
    );
    expect(region.textContent).not.toContain("any tier");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("names a property with no label by its IRI, and leaves out one of no class in particular, on the class it points to", async () => {
    const region = await drawNeighbourhood("ds:Tier", doubled);

    expect(region.textContent).toContain(
      "ds:Component through https://ds.canonical.com/tierC",
    );
    expect(region.textContent).not.toContain("any tier");
  });
});
