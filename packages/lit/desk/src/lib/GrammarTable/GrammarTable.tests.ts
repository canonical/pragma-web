import { afterEach, describe, expect, it } from "vitest";
import "./GrammarTable.js";

async function mount() {
  const table = document.createElement("desk-grammar-table");
  table.entities = [
    { id: "b", name: "list", glyph: "■", vital: "Rows" },
    { id: "s", name: "task", glyph: "Row number", home: "List view" },
    { name: "note", note: "A single note." },
  ];
  table.verbs = [
    {
      name: "open",
      force: "navigate",
      register: "moving",
      key: "Enter",
      on: ["b", "task", "note"],
    },
    {
      name: "copy",
      force: "directive",
      register: "acting",
      on: ["s"],
      gesture: "Click",
      note: "Copy to a group.",
    },
    { name: "back", register: "moving", key: "Escape", on: [] },
    { name: "unfinished", force: "directive", on: ["missing"] },
  ];
  document.body.append(table);
  await table.updateComplete;
  const root = table.shadowRoot;
  if (!root) throw new Error("Missing root");
  const current = () =>
    root.querySelector<HTMLButtonElement>('tbody button[tabindex="0"]');
  return { table, root, current };
}

describe("desk-grammar-table", () => {
  afterEach(() => document.body.replaceChildren());

  it("keeps a native fallback when either input is absent", async () => {
    const table = document.createElement("desk-grammar-table");
    table.innerHTML = "<p>Open a note.</p>";
    table.entities = [{ name: "note" }];
    document.body.append(table);
    await table.updateComplete;
    expect(table.shadowRoot?.querySelector("slot")?.assignedElements()[0]).toBe(
      table.firstElementChild,
    );
    table.verbs = [{ name: "open", on: ["note"] }];
    await table.updateComplete;
    expect(table.shadowRoot?.querySelector("slot")).toBeNull();
    expect(table.textContent).toBe("Open a note.");
  });

  it("falls back to the authored HTML during a partial data update", async () => {
    const { table, root } = await mount();
    table.textContent = "A written alternative.";
    // Hand-written desks can assign JSON before all bindings are in place.
    table.verbs = JSON.parse('[{"name":"unfinished"}]');
    await table.updateComplete;
    expect(root.querySelector("slot")?.assignedNodes()[0]?.textContent).toBe(
      "A written alternative.",
    );
    table.verbs = [{ name: "open", on: ["b"] }];
    await table.updateComplete;
    expect(root.querySelector("aside h3")?.textContent).toContain(
      "open · list",
    );
  });

  it("joins names or ids to verbs and shows the mark, force and key for a selection", async () => {
    const { root, table, current } = await mount();
    expect(root.querySelectorAll('thead th[scope="col"]')).toHaveLength(4);
    expect(root.querySelectorAll('tbody th[scope="row"]')).toHaveLength(4);
    expect(root.querySelectorAll("td button")).toHaveLength(4);
    expect(current()?.getAttribute("aria-label")).toBe("open · list");
    const detail = root.querySelector("aside");
    expect(detail?.textContent).toContain("■");
    expect(detail?.textContent).toContain("Rows");
    expect(detail?.textContent).toContain("navigate");
    expect(detail?.textContent).toContain("Enter");
    root
      .querySelector<HTMLButtonElement>('button[aria-label="copy · task"]')
      ?.click();
    await table.updateComplete;
    expect(current()?.getAttribute("aria-pressed")).toBe("true");
    expect(detail?.textContent).toContain("Copy to a group.");
    expect(detail?.textContent).toContain("Row number");
    expect(detail?.textContent).toContain("Click");
    expect(detail?.textContent).not.toContain("Enter");
  });

  it("moves only through applicable pairs, with one tab stop and support for untargeted movement", async () => {
    const { root, table, current } = await mount();
    async function press(key: string, expected: string) {
      current()?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
      await table.updateComplete;
      expect(root.querySelectorAll('tbody button[tabindex="0"]')).toHaveLength(
        1,
      );
      expect(current()?.getAttribute("aria-label")).toBe(expected);
      expect(root.activeElement).toBe(current());
    }
    await press("End", "open · note");
    await press("Home", "open");
    await press("ArrowRight", "open · list");
    await press("ArrowRight", "open · task");
    await press("ArrowDown", "copy · task");
    await press("ArrowDown", "unfinished");
    expect(root.querySelector("aside")?.textContent).toContain("missing");
    await press("ArrowDown", "back");
    expect(root.querySelector("aside")?.textContent).toContain("Escape");
    expect(root.querySelector("aside h4")).toBeNull();
    await press("ArrowUp", "unfinished");
  });
  it("traces the whole verb and keeps it selected with details hidden", async () => {
    const { root, table, current } = await mount();
    root.querySelector<HTMLButtonElement>("th .pick")!.click();
    await table.updateComplete;
    expect(root.querySelectorAll("thead .active")).toHaveLength(3);
    expect(root.querySelectorAll(".group-start")).toHaveLength(3);
    const toggle = root.querySelector<HTMLButtonElement>(".details-toggle")!;
    toggle.click();
    await table.updateComplete;
    expect(root.querySelector("aside")).toBeNull();
    expect(current()?.getAttribute("aria-label")).toBe("open");
    toggle.click();
    await table.updateComplete;
    expect(root.querySelector("aside h3")?.textContent).toBe("open");
  });

  it("keeps keylist focus, pressed state and current detail together across immutable updates", async () => {
    const { table, root, current } = await mount();
    const press = async (key: string) => {
      current()?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
      await table.updateComplete;
    };
    const check = (
      button: HTMLButtonElement | null | undefined,
      pair: string,
    ) => {
      expect(button).toBeTruthy();
      expect(root.activeElement).toBe(button);
      expect(current()).toBe(button);
      expect(button?.getAttribute("aria-pressed")).toBe("true");
      expect(root.querySelector("aside h3")?.textContent).toBe(pair);
    };
    current()?.focus();
    await press("End");
    const note = current();
    table.entities = table.entities.map((item) => ({ ...item }));
    await table.updateComplete;
    check(note, "open · note");
    await press("ArrowDown");
    const copy = current();
    table.verbs = table.verbs.map((verb) => ({
      ...verb,
      note: "Revised action",
    }));
    await table.updateComplete;
    check(copy, "copy · task");
    expect(root.querySelector("aside")?.textContent).toContain(
      "Revised action",
    );
    table.entities = table.entities.map((item) =>
      item.id === "s" ? { ...item, name: "errand" } : { ...item },
    );
    await table.updateComplete;
    check(copy, "copy · errand");
  });

  it("combines multiword search with force, exposes no matches and restores both axes", async () => {
    const { root, table, current } = await mount();
    const search = root.querySelector("input");
    const force = root.querySelector("select");
    if (!search || !force) throw new Error("Missing filters");
    search.value = "NOTE   enter";
    search.dispatchEvent(new Event("input"));
    await table.updateComplete;
    expect(root.querySelectorAll("tbody tr")).toHaveLength(1);
    expect(root.querySelectorAll("td")).toHaveLength(1);
    expect(current()?.getAttribute("aria-label")).toBe("open · note");
    force.value = "directive";
    force.dispatchEvent(new Event("change"));
    await table.updateComplete;
    expect(root.textContent).toContain("No matches");
    expect(root.querySelector("aside")).toBeNull();
    root.querySelector<HTMLButtonElement>('[part="controls"] button')?.click();
    await table.updateComplete;
    expect(search.value).toBe("");
    expect(force.value).toBe("");
    expect(root.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(root.querySelectorAll("td")).toHaveLength(12);
  });

  it("drops stale detail when the host replaces its data and renders authored labels verbatim", async () => {
    const { table, root, current } = await mount();
    table.entities = [{ name: "<mark>letter</mark>" }];
    table.verbs = [
      { name: "send", on: ["<mark>letter</mark>"], register: "acting" },
    ];
    await table.updateComplete;
    expect(root.querySelector("mark")).toBeNull();
    expect(root.querySelector("aside")?.textContent).toContain(
      "<mark>letter</mark>",
    );
    expect(current()?.getAttribute("aria-label")).toBe(
      "send · <mark>letter</mark>",
    );
    expect(root.querySelector("select")?.textContent).toContain("acting");
  });
});
