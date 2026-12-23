import { describe, expect, it } from "vitest";
import createMachineContext from "../../../testing/createMachineContext.js";
import createParts from "./createParts.js";

describe("createParts", () => {
  it("wires every piece over one query and one edit", () => {
    const { context, listFilter } = createMachineContext("name__contains=a");
    const { chips, clause, editing, view } = createParts(
      context,
      {},
      () => false,
    );
    clause.choose({ kind: "field", field: "cores" });
    expect(editing.readOpen()).toMatchObject({ part: "operator" });
    expect(view.listClauses().map(({ kind }) => kind)).toEqual([
      "filter",
      "draft",
    ]);
    chips.remove("name__contains__0");
    expect(listFilter()).toEqual([]);
  });
});
