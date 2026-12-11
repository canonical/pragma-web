/**
 * The sections the entity page publishes to the side navigation: Anatomy
 * appears for a component's parts or family members even when the graph
 * holds no anatomy DSL, and stays out when it has none of the three.
 */

import { describe, expect, it } from "vitest";
import { componentSections } from "./sections.js";

type Component = Parameters<typeof componentSections>[0];

const node = (curie: string) => ({
  node: { uri: curie, name: curie, _meta: { curie } },
});

const component = (overrides: Record<string, unknown>): Component =>
  ({
    _meta: { curie: "ds:global.component.example" },
    usage: null,
    guidelines: null,
    anatomyDsl: null,
    anatomyClassic: null,
    decisionLog: null,
    subcomponents: { edges: [] },
    specializedBies: { edges: [] },
    inheritsFroms: { edges: [] },
    modifierFamilies: { edges: [] },
    ...overrides,
  }) as unknown as Component;

const ids = (value: Component) => componentSections(value).map(({ id }) => id);

describe("componentSections", () => {
  it("lists Anatomy for parts without an anatomy DSL", () => {
    expect(
      ids(
        component({
          subcomponents: {
            edges: [node("ds:global.subcomponent.card-header")],
          },
        }),
      ),
    ).toEqual([
      "anatomy",
      "component-entity-properties",
      "component-entity-relations",
    ]);
  });

  it("lists Anatomy for family members without an anatomy DSL", () => {
    expect(
      ids(
        component({
          specializedBies: { edges: [node("ds:global.component.icon_button")] },
        }),
      ),
    ).toContain("anatomy");
  });

  it("omits Anatomy when there is no DSL, no parts and no family members", () => {
    expect(ids(component({}))).not.toContain("anatomy");
  });

  it("keeps Anatomy in page order, between Guidelines and Properties", () => {
    expect(
      ids(
        component({
          usage: "u",
          guidelines: "g",
          anatomyDsl: "a",
          decisionLog: "d",
        }),
      ),
    ).toEqual([
      "usage",
      "guidelines",
      "anatomy",
      "component-entity-properties",
      "component-entity-relations",
      "changes",
    ]);
  });
});
