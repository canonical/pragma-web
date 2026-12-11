import { describe, expect, it } from "vitest";
import setPath from "./setPath.js";

describe("setPath", () => {
  it("writes a flat name", () => {
    const values: Record<string, unknown> = {};
    setPath(values, "email", "ada@example.com");
    expect(values).toEqual({ email: "ada@example.com" });
  });

  it("creates objects along a dotted path", () => {
    const values: Record<string, unknown> = {};
    setPath(values, "address.city", "London");
    expect(values).toEqual({ address: { city: "London" } });
  });

  it("creates an array where the next segment is an index, in both forms", () => {
    const dotted: Record<string, unknown> = {};
    setPath(dotted, "contacts.1.email", "grace@example.com");
    expect(Array.isArray(dotted.contacts)).toBe(true);
    expect(dotted).toEqual({
      contacts: [undefined, { email: "grace@example.com" }],
    });
    const bracketed: Record<string, unknown> = {};
    setPath(bracketed, "contacts[1].email", "grace@example.com");
    expect(bracketed).toEqual(dotted);
    const indexed: Record<string, unknown> = {};
    setPath(indexed, "tags.0", "a");
    expect(indexed).toEqual({ tags: ["a"] });
  });

  it("replaces a value that is not a container on the way", () => {
    const values: Record<string, unknown> = { address: "unknown" };
    setPath(values, "address.city", "London");
    expect(values).toEqual({ address: { city: "London" } });
  });

  it("drops an object key written as undefined", () => {
    const values: Record<string, unknown> = {
      address: { city: "London", zip: "N1" },
    };
    setPath(values, "address.city", undefined);
    expect(values).toEqual({ address: { zip: "N1" } });
  });

  it("leaves an array slot undefined, so later items keep their index", () => {
    const values: Record<string, unknown> = { tags: ["a", "b"] };
    setPath(values, "tags.0", undefined);
    expect(values).toEqual({ tags: [undefined, "b"] });
  });

  it("creates nothing to drop a value whose path does not exist", () => {
    const values: Record<string, unknown> = {};
    setPath(values, "address.city", undefined);
    expect(values).toEqual({});
  });

  it("writes nothing for an empty name", () => {
    const values: Record<string, unknown> = { email: "a" };
    setPath(values, "", "b");
    expect(values).toEqual({ email: "a" });
  });
});
