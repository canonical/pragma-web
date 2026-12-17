import { afterEach, expect, it } from "vitest";
import "./ColorMode.js";

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

it("applies and synchronizes a preference", async () => {
  const first = document.createElement("desk-color-mode");
  const second = document.createElement("desk-color-mode");

  document.body.append(first, second);
  await first.updateComplete;
  const control = first.shadowRoot?.querySelector("select");
  if (!control) throw Error("Missing control");
  control.value = "dark";
  control.dispatchEvent(new Event("change"));
  await second.updateComplete;
  expect(second.shadowRoot?.querySelector("select")?.value).toBe(control.value);
  expect(
    document.documentElement.style.getPropertyValue("color-scheme"),
  ).toContain(control.value);
  control.value = "";
  control.dispatchEvent(new Event("change"));
});
it("leaves host theme intact and restores it when returning to System", async () => {
  const root = document.documentElement;
  root.dataset.theme = "custom";
  root.style.colorScheme = "light";
  const el = document.createElement("desk-color-mode");
  document.body.append(el);
  await el.updateComplete;
  const select = el.shadowRoot!.querySelector("select")!;
  expect(root.dataset.theme).toBe("custom");
  for (const value of ["dark", ""]) {
    select.value = value;
    select.dispatchEvent(new Event("change"));
  }
  expect(root.dataset.theme).toBe("custom");
  expect(root.style.colorScheme).toBe("light");
  delete root.dataset.theme;
  root.style.removeProperty("color-scheme");
});
