import { describe, expect, it } from "vitest";
import createMachineContext from "../../../testing/createMachineContext.js";
import { listFieldConjuncts } from "../clauses/index.js";
import { createScope } from "../machine/index.js";
import createFilterEdits from "./createFilterEdits.js";
import type { FilterControl } from "./types.js";

describe("createFilterEdits", () => {
  /** The edits of quick filters, over a query. */
  const createEdits = (params = "") => {
    const { context, said, listFilter } = createMachineContext(params);
    const scope = createScope(context);
    const edits = createFilterEdits(scope);
    const control = (operator: "gte" | "lte"): FilterControl => ({
      id: `cores:${operator}`,
      field: "cores",
      act: {
        kind: "input",
        operator,
        standing:
          listFieldConjuncts(scope.group.state.get(), "cores").find(
            ({ ref }) => ref.operator === operator,
          ) ?? null,
      },
    });
    return { edits, control, said, listFilter };
  };

  it("applies what is typed, then removes it once emptied", () => {
    const { edits, control, said, listFilter } = createEdits();
    edits.type("cores:gte", "2", true);
    edits.commitTyped(control("gte"));
    expect(listFilter()).toEqual(["cores gte 2"]);
    expect(edits.readTyped("cores:gte")).toBeNull();
    edits.type("cores:gte", "", true);
    edits.commitTyped(control("gte"));
    expect(listFilter()).toEqual([]);
    expect(said.map((text) => text.split(" ").at(0))).toEqual([
      "Added",
      "Removed",
    ]);
  });

  it("keeps what it cannot read, with why, until dropped", () => {
    const { edits, control, said } = createEdits();
    edits.type("cores:gte", "x", true);
    edits.commitTyped(control("gte"));
    expect(said).toEqual([edits.readTyped("cores:gte")?.fault]);
    edits.dropTyped("cores:gte");
    expect(edits.readTyped("cores:gte")).toBeNull();
  });

  it("says nothing where the clauses ask what they did", () => {
    const { edits, said } = createEdits("cores__gte=1");
    const predicate = {
      field: "cores",
      operator: "gte",
      operands: [1],
    } as const;
    edits.run("cores", { kind: "setPredicate", predicate });
    expect(said).toEqual([]);
  });
});
