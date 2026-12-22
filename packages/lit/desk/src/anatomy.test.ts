import type { Node } from "@canonical/anatomy-dsl";
import { describe, expect, it } from "vitest";
import { components, readSpec, validate } from "../check-anatomy.mjs";
import "./index.js";

const selectors: Record<string, string> = {
  "current page": "[aria-current=page]",
  "separation range": "input[type=range]",
  "view toggle": ".view",
  part: ".part",
  "part details": "output",
  "unit reference": "header .unit",
  version: ".version",
  approval: ".approval",
  field: ".field",
  kind: "header .kind",
  "code block": "pre",
  code: "code",
  "file name": ".filename",
  "line numbers": ".lines",
  "copy button": ".copy",
  "item link": "a",
  "grid button": "button",
  "track count": "output",
  "column guide": "i",
  preference: "select",
  choice: "option",
  disclosure: "details",
  "layer model": "section",
  "layer diagram": ".stack",
  "layer level": ".level",
  plate: ".plate",
  "downward relation": ".down",
  "upward relation": ".up",
  "layer notes": "ol",
  "layer explanation": "li",
  "layer heading": ".heading",
  "layer metadata": ".meta",
  "layer description": "p:not(.meta)",
  plan: "section",
  "journey graph": ".network",
  persona: ".person",
  "journey choice": ".route",
  "job choice": ".job",
  "visit number": ".order",
  "journey connection": "path",
  "pull request link": "a.pull-request",
  "acceptance criterion": ".criteria li",
  "period heading": ".period, .step-period",
  "band group toggle": ":is(.section, .step-group) button[aria-expanded]",
  "period toggle": ".period-toggle",
  "zoom range": ".zoom input",
  "zoom reset": ".zoom button",
  validation: "[role=alert]",
  "graph door": ".open-graph",
  "expand button": ".expand",
  canvas: ".canvas",
  diagram: ".diagram",
  connections: "svg",
  dependency: ".edge",
  task: ".node, .card",
  lane: ".band, .step-band",
  steps: ".steps",
  "step heading": ".step-legend > :not(.step-period)",
  priorities: ".priorities",
  inspector: "aside",
  table: "table",
  "inspector toggle": ".inspector-toggle",
  "fullscreen toggle": ".fullscreen-toggle",
  "resize handle": ".divider-handle",
  "filter toggle": ".hide-done,.critical-toggle",
  "view choice": "nav > button",
  journeys: "section",
  summary: "[role=status]",
  journey: "article",
  goal: ".goal",
  step: "li",
  requests: "section",
  "message key": ".key",
  sequence: ".sequence",
  actors: ".headings",
  message: "li",
  transcript: ".transcript",
  controls: "[part=controls]",
  "force selector": "select",
  reset: ".reset",
  "details toggle": ".details-toggle",
  matrix: "[part=body]",
  "entity heading": "thead th:not(:first-child)",
  "verb row": "tbody tr",
  "verb heading": "th",
  binding: "td .pick",
  selection: "aside",
  header: "header",
  "collapse button": "button",
  "search field": "label",
  "search input": "input",
  "clear button": "button",
  navigation: "nav",
  "back button": ".back",
  "search result count": "[role=status]",
  item: "li",
  artwork: "[part=artwork]",
  player: "[part=player]",
  "error message": "[role=status]",
  legend: "[part=legend]",
  reference: "[part=reference]",
  "full size link": "[part=open]",
};
function match(node: Node, root: Element | ShadowRoot) {
  for (const { target, relation } of node.edges ?? []) {
    if (relation.slotName) {
      const slot = root.querySelector<HTMLSlotElement>(
        relation.slotName === "default"
          ? "slot:not([name])"
          : 'slot[name="' + relation.slotName + '"]',
      );
      if (!slot && relation.cardinality.startsWith("0")) continue;
      expect(slot, relation.slotName).toBeTruthy();
      const assigned = slot?.assignedElements() ?? [];
      if (relation.cardinality.startsWith("1"))
        expect(assigned.length).toBeGreaterThan(0);
      if (relation.cardinality.endsWith("1"))
        expect(assigned.length).toBeLessThanOrEqual(1);
      if ("discriminator" in target) {
        const allowed = target.cases.map((c) =>
          c.value.split(".").at(-1)?.replaceAll("_", "-"),
        );
        expect(assigned.map((e) => e.localName).sort()).toEqual(allowed.sort());
      }
      continue;
    }
    if ("discriminator" in target) throw new Error("Unmapped switch");
    const role = target.type === "anonymous" ? target.role : target.uri;
    const selector = selectors[role];

    expect(selector, role).toBeTruthy();
    const hits = Array.from(root.querySelectorAll(selector));
    if (relation.cardinality.startsWith("1"))
      expect(hits.length, role).toBeGreaterThan(0);
    if (relation.cardinality.endsWith("1"))
      expect(hits.length, role).toBeLessThanOrEqual(1);
    for (const hit of hits) match(target, hit);
  }
}

function expectedSlots(node: Node): string[] {
  return (node.edges ?? []).flatMap(({ relation, target }) => [
    ...(relation.slotName ? [relation.slotName] : []),
    ...("discriminator" in target ? [] : expectedSlots(target)),
  ]);
}

describe("Anatomy contracts", () => {
  for (const component of components)
    it(component + " matches its published tree", async () => {
      const spec = readSpec(component);
      const tag = spec.uri.split(".").at(-1)?.replaceAll("_", "-") ?? "";
      const host = document.createElement(tag);
      if (tag === "desk-gallery")
        host.innerHTML =
          "<desk-frame></desk-frame><desk-motion-frame></desk-motion-frame>";
      if (tag.endsWith("-frame"))
        host.innerHTML = '<div>Drawing</div><span slot="caption">Study</span>';
      document.body.append(host);
      try {
        if (tag === "desk-menu") host.setAttribute("searchable", "");
        await (host as import("lit").LitElement).updateComplete;
        const root = host.shadowRoot!;
        expect(root).toBeTruthy();
        match(spec, root);
        const actual = Array.from(
          root.querySelectorAll("slot"),
          (slot) => slot.name || "default",
        );
        expect(actual.sort()).toEqual(expectedSlots(spec).sort());
        const fixtures: Record<string, [object, string, number]> = {
          PlanChart: [
            {
              view: "graph",
              byPeriod: true,
              tasks: [
                {
                  id: "A",
                  label: "Build",
                  groups: ["Apps", "Desktop"],
                  acceptanceCriteria: ["Works offline"],
                  period: "0.1",
                },
                { id: "B", label: "Test", needs: ["A"] },
              ],
            },
            ".node",
            2,
          ],
          JourneyMap: [
            {
              journeys: [
                {
                  id: "A",
                  label: "Learn",
                  persona: "Reader",
                  steps: [{ job: "Read" }],
                },
              ],
            },
            ".route",
            1,
          ],
          RequestStack: [
            {
              steps: [
                { kind: "call", from: "User", to: "Desk", label: "Read" },
              ],
            },
            "li",
            1,
          ],
          LayerStack: [
            {
              layers: [
                {
                  id: "a",
                  label: "Promise",
                  description: "Goal",
                  meta: "Scope",
                  down: "refined by",
                  up: "refines",
                },
                { id: "b", label: "Criterion", description: "Evidence" },
              ],
            },
            ".plate",
            2,
          ],
          AnatomyStack: [
            {
              anatomy: {
                node: {
                  role: "card",
                  edges: [
                    { node: { role: "body" }, relation: { cardinality: "1" } },
                  ],
                },
              },
            },
            ".part",
            2,
          ],
          ImplementationCard: [
            {
              card: {
                unit: "B1",
                version: "1",
                goal: "Set up",
                acceptance: ["It runs."],
              },
            },
            ".field li",
            1,
          ],
          GrammarTable: [
            {
              entities: [{ name: "Page" }],
              verbs: [{ name: "Read", on: ["Page"] }],
            },
            "td .pick",
            1,
          ],
        };
        if (fixtures[component]) {
          const [data, selector, count] = fixtures[component];
          Object.assign(host, data);
          await (host as import("lit").LitElement).updateComplete;
          match(spec, root);
          expect(root.querySelectorAll(selector)).toHaveLength(count);
          if (component === "PlanChart")
            expect(root.querySelectorAll(".edge")).toHaveLength(1);
          if (component === "PlanChart") {
            Object.assign(host, { view: "steps" });
            await (host as import("lit").LitElement).updateComplete;
            match(spec, root);
            expect(root.querySelectorAll(".card")).toHaveLength(2);
          }
        }
      } finally {
        host.remove();
      }
    });
  it.each([
    "typo: 1",
    "edges: [{node: {role: item}, relation: {cardinality: maybe}}]",
    "styles: {layout.typo: grid}",
    "uri: duplicate",
  ])("rejects invalid YAML or structure (%s)", (field) => {
    expect(() =>
      validate("Menu", "node:\n  uri: apps.component.desk_menu\n  " + field),
    ).toThrow();
  });
});
