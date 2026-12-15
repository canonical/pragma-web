import "../lib/Menu/Menu.js";
import type Menu from "../lib/Menu/Menu.js";
import { linkURL, title } from "../lib/Menu/navigation.js";

/** Fill an ordinary breadcrumb nav with real links from the active menu path. */
export function breadcrumbs(menu: Menu, nav: HTMLElement) {
  const path = menu.path;
  if (!path.length) return;
  nav.replaceChildren();
  for (const item of path) {
    if (nav.childNodes.length) nav.append(" / ");
    const current = path.at(-1) === item;
    const url = item.url && linkURL(item.url, document.baseURI);
    const crumb = document.createElement(!current && url ? "a" : "span");
    if (url && !current) crumb.setAttribute("href", url);
    if (current) crumb.setAttribute("aria-current", "page");
    crumb.textContent = title(item);
    nav.append(crumb);
  }
}

/** Enhance a hand-written shell. Controls are optional. Call the returned cleanup before removing it. */
export function enhancePage(root: HTMLElement, key = "desk") {
  const events = new AbortController();
  const options = { signal: events.signal };
  const menu = root.querySelector("desk-menu");
  const nav = root.querySelector<HTMLElement>("[data-breadcrumbs]");
  const body = root.querySelector<HTMLElement>(".desk-page-body");
  const mobile = matchMedia("(max-width:45rem)");
  const initial = Array.from(nav?.childNodes ?? []);
  const sync = () => {
    if (!menu) return;
    if (nav) {
      if (menu.path.length) breadcrumbs(menu, nav);
      else nav.replaceChildren(...initial);
    }
    if (body) body.inert = mobile.matches && !menu.collapsed;
  };
  if (menu) {
    if (mobile.matches) menu.collapsed = true;
    menu.updateComplete.then(sync);
    menu.addEventListener("desk-path", sync, options);
    menu.addEventListener("desk-toggle", sync, options);
    menu.addEventListener("focusin", sync, options);
    mobile.addEventListener(
      "change",
      () => {
        menu.restoreWidth();
        sync();
      },
      options,
    );
    root.addEventListener(
      "keydown",
      (e) => {
        if (
          e.key === "Escape" &&
          !e.defaultPrevented &&
          mobile.matches &&
          !menu.collapsed
        ) {
          menu.collapsed = true;
          sync();
          menu.updateComplete.then(() =>
            menu.shadowRoot?.querySelector("button")?.focus(),
          );
        }
      },
      options,
    );
    window.addEventListener(
      "hashchange",
      () => {
        if (mobile.matches) menu.collapsed = true;
        sync();
      },
      options,
    );
  }
  for (const select of Array.from(
    root.querySelectorAll<HTMLSelectElement>("select[data-desk-pref]"),
  )) {
    const pref = select.dataset.deskPref;
    if (pref !== "font" && pref !== "mode") continue;
    const storage = key + ":" + pref;
    try {
      const previous = localStorage.getItem(storage);
      if (Array.from(select.options).some((o) => o.value === previous))
        select.value = previous ?? "";
    } catch {}
    const apply = () => {
      if (pref === "mode")
        root.style.colorScheme = select.value === "auto" ? "" : select.value;
      else
        root.style.setProperty(
          "--typography-font-family-default",
          select.value === "sans" ? "" : select.value,
        );
    };
    apply();
    select.addEventListener(
      "change",
      () => {
        apply();
        try {
          localStorage.setItem(storage, select.value);
        } catch {}
      },
      options,
    );
  }
  const toggle = root.querySelector<HTMLInputElement>("[data-desk-grid]");
  const grid = root.querySelector<HTMLElement>(".desk-grid");
  const lines = document.createElement("div");
  let observer: ResizeObserver | undefined;
  if (toggle && grid && typeof ResizeObserver !== "undefined") {
    lines.className = "desk-guides";
    lines.setAttribute("aria-hidden", "true");
    const redraw = () => {
      const count =
        getComputedStyle(grid).gridTemplateColumns.split(" ").length;
      if (toggle.checked) {
        lines.replaceChildren(
          ...Array.from({ length: count }, () => document.createElement("i")),
        );
        grid.append(lines);
      } else lines.remove();
      const out = root.querySelector("output[data-columns]");
      if (out) out.textContent = String(count);
    };
    observer = new ResizeObserver(redraw);
    observer.observe(grid);
    toggle.addEventListener("change", redraw, options);
  }
  return () => {
    events.abort();
    observer?.disconnect();
    lines.remove();
    if (body) body.inert = false;
  };
}

/** Upgrade the plain HTML scaffold after parsing. Leave other page shapes alone. */
export function mountDesk(
  desk: {
    name: string;
    tabs: { id: string; title: string; file: string }[];
    navigationItems?: Menu["items"];
    presentation?: Menu["presentation"];
  },
  base = document.baseURI,
) {
  const root = document.body;
  const tabs = root.querySelector<HTMLElement>(":scope > [data-desk-nav]");
  const main = root.querySelector<HTMLElement>(":scope > main");
  if (
    !tabs ||
    !main ||
    root.classList.contains("desk-shell") ||
    !customElements.get("desk-menu")
  )
    return;
  const menu = document.createElement("desk-menu");
  const key = "desk:" + new URL(".", base).href;
  menu.storageKey = key + ":nav";
  menu.searchable = true;
  menu.presentation = desk.presentation ?? "plain";
  function resolve(items: Menu["items"]): Menu["items"] {
    return items.map((item) => ({
      ...item,
      ...(item.url !== undefined ? { url: new URL(item.url, base).href } : {}),
      ...(item.items ? { items: resolve(item.items) } : {}),
    }));
  }
  menu.items = desk.navigationItems
    ? resolve(desk.navigationItems)
    : desk.tabs.map((tab) => ({
        key: tab.id,
        label: tab.title,
        url: new URL(tab.file, base).href,
      }));
  menu.innerHTML =
    '<strong slot="title"></strong><small slot="footer">Made with <a href="https://github.com/canonical/pragma-core/tree/main/packages/cli/pragma">Pragma Desk</a></small>';
  const title = menu.querySelector("strong");
  if (title) title.textContent = desk.name;
  const page = document.createElement("div");
  page.className = "desk-page-body";
  page.innerHTML = `<header class="desk-bar">
    <nav data-breadcrumbs aria-label="Breadcrumb"></nav>
    <label><input type="checkbox" data-desk-grid> Grid <output data-columns></output></label>
    <select aria-label="Color mode" data-desk-pref="mode"><option value="auto">System</option><option value="light">Light</option><option value="dark">Dark</option></select>
    <select aria-label="Font" data-desk-pref="font"><option value="sans">Default</option><option value="serif">Serif</option><option value="monospace">Mono</option></select>
    </header><div class="desk-canvas" tabindex="0" role="region" aria-label="Page"><div class="desk-grid"></div></div>`;
  const grid = page.querySelector(".desk-grid");
  const mode = page.querySelector<HTMLSelectElement>('[data-desk-pref="mode"]');
  if (!grid || !mode) return;
  mode.value = document.documentElement.dataset.theme || "auto";
  const theme = () => {
    if (mode.value === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = mode.value;
  };
  mode.addEventListener("change", theme);
  root.classList.add("desk-shell", "desk-scaffold");
  tabs.replaceWith(menu, page);
  if (typeof grid.moveBefore === "function") grid.moveBefore(main, null);
  else grid.append(main);
  enhancePage(root, key);
  theme();
  if (location.hash) {
    try {
      document
        .getElementById(decodeURIComponent(location.hash.slice(1)))
        ?.scrollIntoView();
    } catch {}
  }
}
