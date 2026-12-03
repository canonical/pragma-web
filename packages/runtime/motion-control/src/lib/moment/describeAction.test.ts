import { describe, expect, it } from "vitest";
import describeAction from "./describeAction.js";

describe("describeAction", () => {
  it("names an interaction by its kind", () => {
    expect(describeAction({ do: "tap" })).toBe("Tap");
    expect(describeAction({ do: "drag" })).toBe("Scroll by touch");
  });
  it("says how far and which way a slide goes", () => {
    expect(describeAction({ do: "slide" })).toBe(
      "Slide · a little to the start",
    );
    expect(describeAction({ do: "slide", to: "end", depth: "deep" })).toBe(
      "Slide · all the way to the end",
    );
  });
  it("says which key", () => {
    expect(describeAction({ do: "key", k: "Enter" })).toBe("Key · Enter");
    expect(describeAction({ do: "key" })).toBe("Key · ");
  });
  it("says nothing for a wait", () => {
    expect(describeAction({ do: "wait" })).toBe("");
  });
});
