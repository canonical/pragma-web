import { describe, expect, it } from "vitest";
import { entries, search } from "./navigation.js";

function find(labels: string[], query: string) {
  return search(
    entries(labels.map((label, i) => ({ label, url: `page${i}` }))),
    query,
  ).map(({ item }) => item.label);
}

describe("Menu search", () => {
  it("respects intentional capitals, including mixed-case prefixes and camel case", () => {
    const names = [
      "Upcycle",
      "pc builder",
      "plan chart",
      "PlanChart",
      "Planning Calendar",
    ];
    expect(find(["Upcycle", "PlanChart", "Plan Chart"], "PC")).toEqual([
      "PlanChart",
      "Plan Chart",
      "Upcycle",
    ]);
    expect(find(names, "PC")).toEqual([
      "PlanChart",
      "Planning Calendar",
      "plan chart",
      "pc builder",
      "Upcycle",
    ]);
    expect(find(names, "PlCh")).toEqual(["PlanChart", "plan chart"]);
    expect(find(names, "pC").slice(0, 2)).toEqual([
      "PlanChart",
      "Planning Calendar",
    ]);
    expect(find(names, "pc")[0]).toBe("pc builder");
    expect(find(["Pin Case", "PC", "Plan Chart"], "PC")[0]).toBe("PC");
  });
  it("recognises acronyms and natural title case", () => {
    const labels = ["Rest API", "APIClient", "Api client", "Rapid Choice"];
    expect(find(labels, "API").slice(0, 2)).toEqual(["Rest API", "APIClient"]);
    expect(find(labels, "AC").slice(0, 2)).toEqual(["APIClient", "Api client"]);
    expect(find(["Checklist", "Editorial notes", "Changelog"], "C")).toEqual([
      "Checklist",
      "Changelog",
    ]);
  });
  it("ranks direct hits ahead of abbreviations, misspellings and omitted letters", () => {
    expect(find(["Pragma · Components", "Pragma"], "pragam")).toEqual([
      "Pragma",
      "Pragma · Components",
    ]);
    expect(find(["Frame", "Framers", "Frame gallery"], "frmae")[0]).toBe(
      "Frame",
    );
    expect(find(["F9 · Spacing units"], "spcn")).toEqual([
      "F9 · Spacing units",
    ]);
    expect(find(["F9 · Spacing units"], "SpUn")).toEqual([
      "F9 · Spacing units",
    ]);
    expect(find(["Frame gallery", "Frame", "Gallery frame"], "Frame")[0]).toBe(
      "Frame",
    );
    expect(find(["Knowledge base"], "knoledge")[0]).toBe("Knowledge base");
  });
  it("folds punctuation and accents without accepting an empty query", () => {
    expect(find(["Résumé — Équipe"], "resume equipe")).toEqual([
      "Résumé — Équipe",
    ]);
    expect(find(["Résumé — Équipe"], "RÉ")).toEqual(["Résumé — Équipe"]);
    for (const query of ["", "#", "   ", "[]()!.*"])
      expect(find(["Résumé"], query)).toEqual([]);
  });
  it("prioritises exact IDs, skips disabled rows and never guesses a nearby digit", () => {
    expect(find(["1025 · More", "102 · Desks"], "102")).toEqual([
      "102 · Desks",
      "1025 · More",
    ]);
    const rows = entries([
      { label: "F90 · Sibling", url: "f90" },
      { label: "F9 · Disabled", url: "disabled", disabled: true },
      { label: "F9", key: "heading", presentational: true },
      { label: "Spacing units", key: "F9", url: "f9" },
    ]);
    expect(search(rows, "f9").map((e) => e.item.url)).toEqual(["f9", "f90"]);
    expect(search(rows, "f09")).toEqual([]);
    expect(search(rows, "F99")).toEqual([]);
  });
  it("matches ancestors with a local term and gives scope only a tie break", () => {
    const list = entries([
      {
        label: "Tokens",
        key: "101",
        url: "tokens",
        items: [{ label: "Plan", url: "tokens-plan" }],
      },
      {
        label: "Desks",
        key: "102",
        url: "desks",
        items: [
          {
            label: "Plan",
            url: "desks-plan",
            items: [{ key: "F2", label: "Motion frame", url: "motion" }],
          },
          { label: "Plan data and layout", key: "P2", url: "data" },
        ],
      },
    ]);
    const active = list.find((e) => e.item.url === "motion");
    const result = (query: string) =>
      search(list, query, active).map((e) => e.item.url);
    expect(result("102 MoFr")).toEqual(["motion"]);
    expect(result("Tokens plan")).toEqual(["tokens-plan"]);
    expect(result("Plan")).toEqual(["desks-plan", "tokens-plan", "data"]);
    expect(result("Desks")).toEqual(["desks"]);
    expect(result("101 MoFr")).toEqual([]);
  });
});
