import { describe, expect, it } from "vitest";
import splitPath from "./splitPath.js";

describe("splitPath", () => {
  it("splits a flat name into one segment", () => {
    expect(splitPath("email")).toEqual(["email"]);
  });

  it("splits react-hook-form's dotted form", () => {
    expect(splitPath("contacts.0.email")).toEqual(["contacts", "0", "email"]);
  });

  it("splits SvelteKit's bracket form the same way", () => {
    expect(splitPath("contacts[0].email")).toEqual(["contacts", "0", "email"]);
    expect(splitPath("matrix[1][2]")).toEqual(["matrix", "1", "2"]);
  });

  it("gives no segment for an empty name", () => {
    expect(splitPath("")).toEqual([]);
  });
});
