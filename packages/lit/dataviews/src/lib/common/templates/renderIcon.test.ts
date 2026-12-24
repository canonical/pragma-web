import { describe, expect, it } from "vitest";
import { drawPage } from "../../../../testing/index.js";
import renderIcon from "./renderIcon.js";

describe("renderIcon", () => {
  it("draws the design system's icon by its name, hidden from assistive technology", () => {
    const icon = drawPage(renderIcon("chevron-up")).querySelector("svg");

    expect(icon?.getAttribute("class")).toBe("ds icon");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.querySelector("use")?.getAttribute("href")).toBe(
      "/icons/chevron-up.svg#chevron-up",
    );
  });

  it("is an image of its name where it is given one", () => {
    const icon = drawPage(
      renderIcon("chevron-right", { label: "Next page", className: "chevron" }),
    ).querySelector("svg");

    expect(icon?.getAttribute("role")).toBe("img");
    expect(icon?.getAttribute("aria-label")).toBe("Next page");
    expect(icon?.hasAttribute("aria-hidden")).toBe(false);
    expect(icon?.getAttribute("class")).toBe("ds icon chevron");
  });
});
