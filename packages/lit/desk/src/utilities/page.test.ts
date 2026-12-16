import { afterEach, expect, it, vi } from "vitest";
import { enhancePage, mountDesk } from "./page.js";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  document.body.className = "";
  localStorage.clear();
});
it("registers the menu and updates links as the path changes", async () => {
  document.body.innerHTML =
    "<desk-menu></desk-menu><nav data-breadcrumbs>Start</nav>";
  const menu = document.querySelector("desk-menu")!;
  const nav = document.querySelector("nav")!;
  menu.items = [
    {
      label: "Overview",
      url: "#home",
      items: [{ label: "Details", url: "#new" }],
    },
  ];
  menu.current = "#home";
  const clean = enhancePage(document.body);
  await menu.updateComplete;
  expect(nav.textContent).toBe("Overview");
  menu.current = "#new";
  await menu.updateComplete;
  expect(nav.textContent).toBe("Overview / Details");
  menu.current = "#missing";
  await menu.updateComplete;
  expect(nav.textContent).toBe("Start");
  clean();
});
it("keeps the document readable on a phone after visiting on desktop", async () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal("matchMedia", () => media);
  localStorage.setItem("desktop", JSON.stringify({ collapsed: false }));
  document.body.className = "desk-shell";
  document.body.innerHTML =
    '<desk-menu storage-key="desktop"></desk-menu><div class="desk-page-body"></div>';
  const menu = document.querySelector("desk-menu")!;
  const clean = enhancePage(document.body);
  await menu.updateComplete;
  expect(menu.collapsed).toBe(true);
  expect(document.querySelector<HTMLElement>(".desk-page-body")?.inert).toBe(
    false,
  );
  media.matches = false;
  media.dispatchEvent(new Event("change"));
  expect(menu.collapsed).toBe(false);
  clean();
});
it("upgrades the existing main exactly once", async () => {
  document.body.innerHTML = "<nav data-desk-nav></nav><main>My notes</main>";
  const main = document.querySelector("main");
  const desk = {
    name: "Notes",
    tabs: [{ id: "info", title: "Info", file: "index.html" }],
  };
  mountDesk(desk);
  mountDesk(desk);
  const menu = document.querySelector("desk-menu")!;
  await menu.updateComplete;
  expect(menu.items[0].label).toBe("Info");
  expect(document.querySelector(".desk-grid > main")).toBe(main);
  expect(document.querySelectorAll("desk-menu")).toHaveLength(1);
});
