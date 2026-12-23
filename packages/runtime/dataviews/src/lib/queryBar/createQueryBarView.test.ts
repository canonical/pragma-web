import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";

describe("createQueryBarView", () => {
  it("finds what each control is", () => {
    const { view, clause, readDraft } = createQueryBarParts("name__contains=a");
    const id = "name__contains__0";
    expect(view.locate("entry").kind).toBe("entry");
    expect(view.locate(`${id}:value`).kind).toBe("part");
    expect(view.locate(`${id}:remove`).kind).toBe("remove");
    expect(view.locate("nowhere").kind).toBe("other");
    clause.openPart(readDraft(), "value");
    expect(view.locate(`${id}:entry`).kind).toBe("edit");
    expect(view.findControl(id)).toBe(`${id}:entry`);
    expect(view.findControl("nowhere")).toBeNull();
  });

  it("reads a wish for focus as a control that stands", () => {
    const { view, editing } = createQueryBarParts("name__contains=a");
    const resolve = () => view.resolveFocus(view.listClauses());
    expect(resolve()).toBeNull();
    editing.wish({ kind: "item", item: "gone" });
    expect(resolve()).toEqual({ kind: "control", id: "entry" });
    const beyond = { kind: "beyond", direction: "forward" } as const;
    editing.wish(beyond);
    expect(resolve()).toBe(beyond);
  });

  it("puts a clause being built after those that apply", () => {
    const { view, clause } = createQueryBarParts("name__contains=a");
    clause.choose({ kind: "field", field: "cores" });
    expect(view.read()).toMatchObject({
      clauses: [{ kind: "filter" }, { kind: "draft" }],
      applied: 1,
      tabStop: "draft:entry",
    });
  });
});
