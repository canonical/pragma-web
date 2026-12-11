import { describe, expect, it } from "vitest";
import normalizePath from "./normalizePath.js";

describe("normalizePath", () => {
  it("joins the segments of either path form with dots", () => {
    expect(normalizePath("contacts[0].email")).toBe("contacts.0.email");
    expect(normalizePath("contacts.0.email")).toBe("contacts.0.email");
    expect(normalizePath("email")).toBe("email");
  });
});
