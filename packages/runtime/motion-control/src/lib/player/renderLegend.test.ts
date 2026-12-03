// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { SYMBOLS } from "../cast/index.js";
import renderLegend from "./renderLegend.js";

describe("renderLegend", () => {
  it("shows one specimen per symbol, with its name and what it stands for", () => {
    const into = document.createElement("div");
    into.innerHTML = "<p>previous content</p>";
    renderLegend(into);
    expect(into.classList.contains("mo-legend")).toBe(true);
    expect(into.querySelectorAll(".mo-spec")).toHaveLength(
      Object.keys(SYMBOLS).length,
    );
    expect(into.querySelectorAll(".mo-spec-box:empty")).toHaveLength(0);
    expect(into.textContent).toContain("Scroll by touch");
    expect(into.textContent).toContain("a keycap with the key's name");
    expect(into.textContent).not.toContain("previous content");
  });
});
