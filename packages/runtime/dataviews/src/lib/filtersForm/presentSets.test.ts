import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import type { Facet } from "../result/index.js";
import presentSets from "./presentSets.js";

const status = {
  field: "status",
  kind: "choices",
  options: ["failed", "ready"],
} as const;
const zone = { field: "zone", kind: "choices" } as const;

const listChecked = ({ controls }: ReturnType<typeof presentSets>) =>
  controls.flatMap((control) =>
    control.kind === "choices"
      ? control.options.flatMap(({ value, checked }) => (checked ? value : []))
      : [],
  );

/** What each checkbox sets as it is chosen, and where focus goes. */
const listSets = ({ acts }: ReturnType<typeof presentSets>) =>
  acts.flatMap((act) =>
    act.kind === "set"
      ? [{ operands: act.readOperands(), focus: act.focus }]
      : [],
  );

describe("presentSets", () => {
  it("offers any-of while nothing stands, each option under the wire's name", () => {
    const { controls } = presentSets(createFiltersScene(status));
    expect(controls).toMatchObject([
      {
        id: "status:isAny",
        label: "status is any of",
        name: "status",
        switch: null,
        options: [
          { id: "status:isAny:string:failed", value: "failed", count: null },
          { id: "status:isAny:string:ready", value: "ready" },
        ],
      },
    ]);
  });

  it("offers none-of only without any-of", () => {
    const scene = createFiltersScene(status);
    expect(
      presentSets({ ...scene, offered: ["isNone"] }).controls,
    ).toMatchObject([{ id: "status:isNone", name: "status__isNone" }]);
    expect(presentSets({ ...scene, offered: [] }).controls).toEqual([]);
  });

  it("turns a set that stands into the other, by a link until scripts run", () => {
    const { controls, acts } = presentSets(
      createFiltersScene(status, "status=failed"),
    );
    expect(controls).toMatchObject([
      {
        switch: {
          label: "Match none of these instead",
          href: "/m?status__isNone=failed&page=1&size=50",
        },
      },
    ]);
    expect(acts.at(-1)).toMatchObject({ kind: "edit", focus: "filters" });
  });

  it("turns none into a set that stands, or one the source does not offer", () => {
    const both = createFiltersScene(
      status,
      "status=failed&status__isNone=ready",
    );
    expect(presentSets(both).controls).toMatchObject([
      { id: "status:isAny", switch: null },
      { id: "status:isNone", switch: null },
    ]);
    const one = createFiltersScene(status, "status=failed");
    expect(presentSets({ ...one, offered: ["isAny"] }).controls).toMatchObject([
      { switch: null },
    ]);
  });

  it("lets a set the source no longer offers only shrink", () => {
    const presented = presentSets({
      ...createFiltersScene(status, "status=failed"),
      offered: [],
    });
    expect(presented.controls).toMatchObject([
      { options: [{ disabled: false }, { disabled: true }] },
    ]);
    expect(listSets(presented)).toEqual([{ operands: null, focus: "filters" }]);
  });

  it("hands focus to the group only when the checkbox goes with the choice", () => {
    const scene = createFiltersScene(status, "status__isNone=failed");
    // None-of is offered only while it stands: its last option takes it along.
    expect(listSets(presentSets(scene)).slice(2)).toEqual([
      { operands: null, focus: "filters" },
      { operands: ["failed", "ready"], focus: null },
    ]);
    const any = createFiltersScene(status, "status=failed");
    expect(presentSets(any).acts.at(0)).toMatchObject({ focus: null });
    expect(
      presentSets({ ...any, isShownByOne: true }).acts.at(0),
    ).toMatchObject({ focus: "filters" });
  });

  it("lists the server's options once each, then those only the set holds", () => {
    const scene = {
      ...createFiltersScene(zone, "zone=a&zone=old"),
      serverOptions: ["b", "a"],
    };
    const presented = presentSets(scene);
    expect(presented.controls).toMatchObject([
      { options: [{ value: "b" }, { value: "a" }, { value: "old" }] },
    ]);
    expect(listChecked(presented)).toEqual(["a", "old"]);
    // Unticked, "old" is listed no more; "a" stays.
    expect(listSets(presented).slice(1)).toEqual([
      { operands: ["old"], focus: null },
      { operands: ["a"], focus: "filters" },
    ]);
  });

  it("has no control where nothing lists the server's options", () => {
    expect(presentSets(createFiltersScene(zone)).controls).toEqual([]);
  });

  it("counts a declared option by its value and type, and one unlisted as none", () => {
    const facet: Facet = {
      kind: "values",
      values: [
        { value: "failed", count: { kind: "exact", value: 2 } },
        { value: true, count: { kind: "exact", value: 9 } },
      ],
    };
    expect(
      presentSets({ ...createFiltersScene(status), facet }).controls,
    ).toMatchObject([{ options: [{ count: "2" }, { count: "0" }] }]);
    const codes = { field: "code", kind: "choices", options: [42] } as const;
    const asText: Facet = {
      kind: "values",
      values: [{ value: "42", count: { kind: "exact", value: 3 } }],
    };
    expect(
      presentSets({ ...createFiltersScene(codes), facet: asText }).controls,
    ).toMatchObject([{ options: [{ count: "0" }] }]);
    expect(
      presentSets({
        ...createFiltersScene(zone),
        serverOptions: ["42"],
        facet: asText,
      }).controls,
    ).toMatchObject([{ options: [{ count: "3" }] }]);
  });

  it("has no name without an address", () => {
    expect(
      presentSets({ ...createFiltersScene(status), hasHref: false }).controls,
    ).toMatchObject([{ name: null }]);
  });
});
