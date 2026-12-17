import { afterEach, expect, it } from "vitest";
import "./FontSelector.js";

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

it("applies and synchronizes a preference", async () => {
  const first = document.createElement("desk-font-selector");
  const second = document.createElement("desk-font-selector");
  first.local = second.local = true;
  document.body.append(first, second);
  await first.updateComplete;
  const control = first.shadowRoot?.querySelector("select");
  if (!control) throw Error("Missing control");
  control.value = "Inter";
  control.dispatchEvent(new Event("change"));
  await second.updateComplete;
  expect(second.shadowRoot?.querySelector("select")?.value).toBe(control.value);
  expect(
    document.documentElement.style.getPropertyValue(
      "--typography-font-family-default",
    ),
  ).toContain(control.value);
  control.value = "";
  control.dispatchEvent(new Event("change"));
});
it("preserves the host typeface on load and on reset", async () => {
  const root = document.documentElement;
  const key = "--typography-font-family-default";
  root.style.setProperty(key, "serif");
  const el = document.createElement("desk-font-selector");
  el.local = true;
  document.body.append(el);
  await el.updateComplete;
  const select = el.shadowRoot!.querySelector("select")!;
  expect(root.style.getPropertyValue(key)).toBe("serif");
  for (const value of ["Inter", ""]) {
    select.value = value;
    select.dispatchEvent(new Event("change"));
  }
  expect(root.style.getPropertyValue(key)).toBe("serif");
  root.style.removeProperty(key);
});
