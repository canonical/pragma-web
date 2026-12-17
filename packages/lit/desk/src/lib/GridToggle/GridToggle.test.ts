import { afterEach, expect, it } from "vitest";
import "./GridToggle.js";

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

it("reports the computed tracks and toggles guides without changing the target", async () => {
  const grid = document.createElement("main");
  grid.id = "tracks";
  grid.style.gridTemplateColumns = "30px 60px";
  const el = document.createElement("desk-grid-toggle");
  el.htmlFor = grid.id;
  document.body.append(grid, el);
  await el.updateComplete;
  await el.updateComplete;
  expect(el.shadowRoot?.querySelector("output")?.textContent).toBe("2");
  el.shadowRoot?.querySelector("button")?.click();
  await el.updateComplete;
  expect(el.shadowRoot?.querySelectorAll("i")).toHaveLength(2);
  expect(grid.childNodes.length).toBe(0);
});
