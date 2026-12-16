import { afterEach, describe, expect, it } from "vitest";
import "../Frame/Frame.js";
import "./Gallery.js";

describe("desk-gallery", () => {
  afterEach(() => document.body.replaceChildren());

  it("reflects each presentation without replacing or reordering its works", async () => {
    const gallery = document.createElement("desk-gallery");
    const a = document.createElement("desk-frame");
    const b = document.createElement("desk-frame");
    gallery.append(a, b);
    document.body.append(gallery);
    await gallery.updateComplete;
    expect(gallery.layout).toBe("pairs");
    for (const mode of ["wall", "study", "pairs"] as const) {
      gallery.layout = mode;
      await gallery.updateComplete;
      expect(gallery.getAttribute("layout")).toBe(mode);
      const slot = gallery.shadowRoot?.querySelector("slot");
      expect(slot?.assignedElements()[0]).toBe(a);
      expect(slot?.assignedElements()[1]).toBe(b);
    }
  });

  it("uses pairs for unknown layout values or a removed attribute", async () => {
    const gallery = document.createElement("desk-gallery");
    document.body.append(gallery);
    gallery.setAttribute("layout", "mosaic");
    await gallery.updateComplete;
    expect(gallery.layout).toBe("pairs");
    gallery.layout = "study";
    await gallery.updateComplete;
    gallery.removeAttribute("layout");
    await gallery.updateComplete;
    expect(gallery.layout).toBe("pairs");
  });
});
