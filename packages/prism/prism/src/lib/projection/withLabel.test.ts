import { describe, expect, it } from "vitest";
import withLabel from "./withLabel.js";

const uri = "https://example.com/thing";

describe("withLabel", () => {
  it("keeps a label that has text, as the same slots", () => {
    const slots = { label: "Button", category: "Component" };

    expect(withLabel(slots, "ex:thing", uri)).toBe(slots);
  });

  it("names a thing with an empty label by its compact name, then its IRI", () => {
    expect(withLabel({ label: "  " }, "ex:thing", uri).label).toBe("ex:thing");
    expect(withLabel({ label: "" }, " ", uri).label).toBe(uri);
  });
});
