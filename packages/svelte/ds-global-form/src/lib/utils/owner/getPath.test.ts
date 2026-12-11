import { describe, expect, it } from "vitest";
import getPath from "./getPath.js";

const values = {
  email: "ada@example.com",
  address: { city: "London" },
  contacts: [{ email: "grace@example.com" }],
};

describe("getPath", () => {
  it("reads a flat name", () => {
    expect(getPath(values, "email")).toBe("ada@example.com");
  });

  it("reads a nested path in both forms", () => {
    expect(getPath(values, "address.city")).toBe("London");
    expect(getPath(values, "contacts.0.email")).toBe("grace@example.com");
    expect(getPath(values, "contacts[0].email")).toBe("grace@example.com");
  });

  it("returns undefined when the path stops early", () => {
    expect(getPath(values, "contacts.3.email")).toBeUndefined();
    expect(getPath(values, "email.domain")).toBeUndefined();
    expect(getPath(null, "email")).toBeUndefined();
  });

  it("returns the values themselves for an empty name", () => {
    expect(getPath(values, "")).toBe(values);
  });
});
