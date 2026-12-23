import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import presentEntry from "./presentEntry.js";

describe("presentEntry", () => {
  const { scope, readDraft } = createQueryBarParts("name__contains=a");
  const present = (field: string, invalid: string | null) =>
    presentEntry(
      { draft: readDraft(), part: "value", typed: "1", invalid },
      { clauseId: "c", field, label: "Value", position: 2 },
      scope.readWords(),
    );

  it("holds what is typed, where it stands and what it is called", () => {
    expect(present("name", null)).toEqual({
      id: "c:entry",
      part: "value",
      position: 2,
      label: "Value",
      value: "1",
      format: null,
      template: null,
      suffix: null,
      fault: null,
    });
  });

  it("says why what is typed cannot apply", () => {
    expect(present("cores", "not a number").fault).toMatch(/not a number/i);
  });
});
