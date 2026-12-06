import { describe, expect, it } from "vitest";
import findTagAttributeProblem from "./findTagAttributeProblem.js";

describe("findTagAttributeProblem", () => {
  it.each([
    ["iconSet", "brand"],
    ["icon", "mdi:home"],
    ["data-time", "time: 3pm"],
    ["href", "/docs"],
    ["srcSet", "a.png 1x, b.png 2x"],
    ["open", true],
  ])("accepts %s=%j", (name, value) => {
    expect(findTagAttributeProblem(name, value)).toBeUndefined();
  });

  it.each([
    ["HREF", "/x", "must be spelled in lower camel case"],
    ["formAction", "/x", "is not allowed"],
    ["hasOwnProperty", "x", "is not allowed"],
    ["id", "location", "must contain a hyphen"],
    ["to", "javascript:x", "must not start with `javascript:`"],
    ["href", "tel:+44", "must hold a relative URL"],
    ["srcSet", "a.png 1x, tel:1 2x", "must hold a relative URL"],
  ])("refuses %s=%j", (name, value, problem) => {
    expect(findTagAttributeProblem(name, value)).toContain(problem);
  });
});
