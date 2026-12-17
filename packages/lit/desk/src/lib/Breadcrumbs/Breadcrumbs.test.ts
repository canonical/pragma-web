import { afterEach, expect, it } from "vitest";
import "./Breadcrumbs.js";

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

it("follows a menu with a descriptor base and authored ancestors", async () => {
  await import("../Menu/Menu.js");
  const menu = document.createElement("desk-menu");
  menu.id = "pages";
  menu.base = "https://example.test/desk/";
  menu.current = "study.html";
  menu.items = [{ label: "Study", url: "study.html" }];
  document.body.append(menu);
  const el = document.createElement("desk-breadcrumbs");
  el.ancestors = [{ label: "Root", url: "../" }];
  el.htmlFor = "pages";
  document.body.append(el);
  await menu.updateComplete;
  await el.updateComplete;
  expect(el.shadowRoot?.querySelector("a")?.href).toBe("https://example.test/");
  expect(el.shadowRoot?.querySelector("[aria-current]")?.textContent).toBe(
    "Study",
  );
  menu.items = [{ label: "Example", url: "study.html" }];
  await menu.updateComplete;
  await el.updateComplete;
  expect(el.shadowRoot?.querySelector("[aria-current]")?.textContent).toBe(
    "Example",
  );
});
