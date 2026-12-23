import { describe, expect, it } from "vitest";
import readRowName from "./readRowName.js";

const row = { id: "m1", label: null, header: "alpha", drawsHeader: false };

describe("readRowName", () => {
  it("prefers the application's name, and takes a blank one as none", () => {
    expect(readRowName({ ...row, label: "Alpha, in Oslo" })).toEqual({
      name: "Alpha, in Oslo",
      fromHeader: false,
    });
    for (const label of ["", "  "]) {
      expect(readRowName({ ...row, label })).toEqual(readRowName(row));
      expect(readRowName({ ...row, label, header: null }).name).toBe("m1");
    }
  });

  it("takes the header's text, which the row can point at", () => {
    expect(readRowName(row)).toEqual({ name: "alpha", fromHeader: true });
  });

  it("points at no header that draws its own cell", () => {
    expect(readRowName({ ...row, drawsHeader: true })).toEqual({
      name: "alpha",
      fromHeader: false,
    });
  });

  it("falls back to the identity without a header, or under a blank one", () => {
    for (const header of [null, "", "  "]) {
      expect(readRowName({ ...row, header })).toEqual({
        name: "m1",
        fromHeader: false,
      });
    }
  });
});
