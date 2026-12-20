import { afterEach, expect, it } from "vitest";
import "./Menu.js";
import type { DeskItem } from "./types.js";

const items: DeskItem[] = [
  { label: "Overview", url: "index.html" },
  { label: "Work", key: "group", presentational: true },
  {
    label: "Desks",
    url: "desk.html",
    key: "102",
    items: [
      {
        label: "Plan Chart",
        url: "plan.html",
        items: [{ label: "Review", url: "review.html" }],
      },
      {
        label: "Studio",
        url: "studio.html",
        mode: "drill",
        items: [{ label: "Frames", url: "frames.html" }],
      },
    ],
  },
  { label: "Broken", url: "javascript:void(0)" },
];
async function setup(current = "index.html") {
  const menu = document.createElement("desk-menu");
  menu.items = items;
  menu.current = current;
  menu.storageKey = "menu-test";
  menu.searchable = true;
  menu.innerHTML = '<a href="index.html">Overview</a>';
  document.body.append(menu);
  await menu.updateComplete;
  return menu;
}
afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});
it("restores a deep path and lets the reader move up without changing the page", async () => {
  const menu = await setup("review.html");
  expect(menu.path.map((n) => n.label)).toEqual([
    "Desks",
    "Plan Chart",
    "Review",
  ]);
  const root = menu.shadowRoot!;
  expect(root.querySelector("[aria-current]")?.textContent?.trim()).toBe(
    "Review",
  );
  root.querySelector<HTMLButtonElement>(".back")?.click();
  await menu.updateComplete;
  expect(root.querySelector('a[href^="javascript:"]')).toBeNull();
  expect(root.querySelector(".heading")).toBeNull();
  expect(menu.querySelector("a")).toBeTruthy();
  expect(menu.current).toBe("review.html");
});
it("searches collapsed descendants and restores the branch after Escape", async () => {
  const menu = await setup("desk.html");
  const root = menu.shadowRoot!;
  root
    .querySelector<HTMLButtonElement>('[aria-label="Toggle Plan Chart"]')
    ?.click();
  await menu.updateComplete;
  const field = root.querySelector("input")!;
  field.value = "frames";
  field.dispatchEvent(new Event("input"));
  await menu.updateComplete;
  expect(root.querySelector("nav a")?.getAttribute("href")).toContain(
    "frames.html",
  );
  field.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  await menu.updateComplete;
  expect(root.querySelector('a[href$="review.html"]')).toBeTruthy();
  menu.remove();
  const reopened = await setup("desk.html");
  expect(
    reopened.shadowRoot?.querySelector('a[href$="review.html"]'),
  ).toBeTruthy();
});
it("handles invalid local preferences and allows a presentational heading", async () => {
  localStorage.setItem("menu-test", "{");
  const menu = await setup();
  menu.presentation = "groups";
  await menu.updateComplete;
  expect(menu.shadowRoot?.querySelector(".heading")?.textContent).toBe("Work");
});
it("resolves navigation icons and links against one explicit base", async () => {
  const menu = await setup();
  menu.base = "https://example.org/notes/";
  menu.items = [{ label: "Home", url: "index.html", icon: "favicon.svg" }];
  await menu.updateComplete;
  expect(menu.shadowRoot?.querySelector("img")?.src).toBe(
    "https://example.org/notes/favicon.svg",
  );
  expect(menu.shadowRoot?.querySelector("a")?.href).toBe(
    "https://example.org/notes/index.html",
  );
});
it("restores scroll when a deferred descriptor supplies the rows", async () => {
  const menu = document.createElement("desk-menu");
  document.body.append(menu);
  await menu.updateComplete;
  sessionStorage.setItem("late:scroll", "52");
  menu.storageKey = "late";
  menu.items = items;
  await menu.updateComplete;
  expect(menu.shadowRoot?.querySelector("nav")?.scrollTop).toBe(52);
  sessionStorage.removeItem("late:scroll");
});

it("resizes from the keyboard, remembers the width for a day and resets on double-click", async () => {
  const menu = await setup();
  const handle = menu.shadowRoot?.querySelector<HTMLElement>(".divider-handle");
  handle?.dispatchEvent(new KeyboardEvent("keydown", { key: "Home" }));
  handle?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
  await menu.updateComplete;
  expect(menu.style.inlineSize).toBe("208px");
  expect(JSON.parse(localStorage.getItem("menu-test") ?? "{}").width).toBe(208);
  menu.remove();
  let reopened = await setup();
  expect(reopened.style.inlineSize).toBe("208px");
  const saved = JSON.parse(localStorage.getItem("menu-test") ?? "{}");
  localStorage.setItem(
    "menu-test",
    JSON.stringify({ ...saved, widthSet: Date.now() - 25 * 60 * 60 * 1000 }),
  );
  reopened.remove();
  expect((await setup()).style.inlineSize).toBe("");
  document.body.replaceChildren();
  localStorage.setItem("menu-test", JSON.stringify(saved));
  reopened = await setup();
  reopened.collapsed = true;
  await reopened.updateComplete;
  expect(reopened.style.inlineSize).toBe("");
  expect(reopened.shadowRoot?.querySelector(".divider-handle")).toBeNull();
  reopened.collapsed = false;
  await reopened.updateComplete;
  reopened.shadowRoot
    ?.querySelector(".divider-handle")
    ?.dispatchEvent(new MouseEvent("dblclick"));
  await reopened.updateComplete;
  expect(reopened.style.inlineSize).toBe("");
  expect(
    JSON.parse(localStorage.getItem("menu-test") ?? "{}").width,
  ).toBeUndefined();
});
