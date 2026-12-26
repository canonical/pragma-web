import {
  createAddressedNavigation,
  installPopoverStandIn,
  installResizeObserverStandIn,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
  resetForm,
} from "../../../../testing/index.js";
import "../DataViews/index.js";
import "./index.js";
import type { DataViewsQueryBarProps } from "./types.js";

const draw = (
  provider = createStoryProvider({ query: "status=failed" }),
  props: Pick<DataViewsQueryBarProps, "quickFilters" | "presets"> = {},
) => {
  const page = drawPage(
    html`<ds-data-views .provider=${provider}
      ><ds-data-views-query-bar
        .quickFilters=${props.quickFilters}
        .presets=${props.presets}
      ></ds-data-views-query-bar
    ></ds-data-views>`,
  );
  const element = page.querySelector("ds-data-views-query-bar");
  const root = element?.shadowRoot;
  if (element == null || root == null) throw new Error("expected the bar");
  return { page, element, root, provider };
};

describe("ds-data-views-query-bar", () => {
  let uninstall: () => void;
  beforeAll(() => {
    standInDialogs();
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it("draws the bar and its sheet in one shadow root, and takes no provider of its own", () => {
    const { element, root } = draw();
    const inner = [...root.children].filter(
      ({ localName }) => localName !== "style",
    );

    expect(inner.map(({ localName }) => localName)).toEqual(["div", "dialog"]);
    expect(inner[0]?.className).toBe("ds data-views-query-bar");
    expect(inner[0]?.hasAttribute("data-hydrated")).toBe(true);
    expect(inner[0]?.getAttribute("data-control")).toBe("query-bar");
    expect(inner[1]?.className).toBe("ds data-views-query-bar-sheet");
    expect(element).not.toHaveProperty("provider");
  });

  it("names its field by its label, and by the messages' words without one", () => {
    const { page, element, root } = draw();
    const toolbar = root.querySelector('[role="toolbar"]');
    expect(toolbar?.getAttribute("aria-label")).toBe("Filter machines");

    element.setAttribute("label", "Narrow the machines");
    flushUpdates(page);

    expect(toolbar?.getAttribute("aria-label")).toBe("Narrow the machines");
  });

  it("shows each clause of the query as a chip, and removes one by its control", () => {
    const { page, root, provider } = draw();
    const chip = root.querySelector(".ds.query-chips .ds.query-chip");
    expect(
      [...(chip?.querySelectorAll(".ds.query-chip-segment .text") ?? [])].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["Status", ":", "failed"]);

    chip?.querySelector<HTMLElement>(".remove")?.click();
    flushUpdates(page);

    expect(provider.store.query.state.get().slice.filter).toEqual([]);
    expect(root.querySelector(".ds.query-chips")).toBeNull();
  });

  it("suggests as the entry takes focus, in a popover its entry controls by ids of the same root", () => {
    const { page, root } = draw();
    const entry = root.querySelector<HTMLInputElement>(
      '[data-control="entry"]',
    );
    if (entry === null) throw new Error("expected the entry");

    entry.focus();
    entry.value = "ow";
    entry.dispatchEvent(new Event("input", { bubbles: true }));
    flushUpdates(page);

    const listbox = root.querySelector('[role="listbox"]');
    expect(entry.getAttribute("aria-expanded")).toBe("true");
    expect(entry.getAttribute("aria-controls")).toBe(listbox?.id);
    expect(listbox?.closest("[popover]")?.matches(":popover-open")).toBe(true);
    expect(
      [...(listbox?.querySelectorAll(".option-label") ?? [])].map(
        ({ textContent }) => textContent,
      ),
    ).toContain("Owner");
  });

  it("draws the quick filters beside the field: words, and a button whose panel applies each choice", () => {
    const { page, root, provider } = draw(createStoryProvider(), {
      quickFilters: ["status", "cores"],
    });
    const quick = root.querySelector(".line > .quick-filters");

    expect(
      quick?.querySelector(".ds.filter-options .label")?.textContent,
    ).toContain("Status");
    expect(quick?.querySelector(".ds.filter-button")).not.toBeNull();

    [...(quick?.querySelectorAll<HTMLElement>("button.word") ?? [])]
      .find(({ textContent }) => textContent?.trim() === "failed")
      ?.click();
    flushUpdates(page);

    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
  });

  it("takes its narrow form below its width: the entry only searches, and the summary opens the sheet", () => {
    const observer = installResizeObserverStandIn();
    const { page, element, root } = draw();

    observer.resize(element, 320);
    flushUpdates(page);
    expect(root.querySelector(".ds.query-input .ds.query-chips")).toBeNull();
    expect(
      root.querySelector('[role="toolbar"]')?.getAttribute("aria-label"),
    ).toBe("Search machines");

    root.querySelector<HTMLElement>(".summary")?.click();
    flushUpdates(page);
    const dialog = root.querySelector("dialog");
    expect(dialog?.open).toBe(true);
    expect(dialog?.querySelector(".chips .ds.query-chip")).not.toBeNull();
    expect(dialog?.querySelector("form.filters")?.id).toBe("sheet-filters");
    expect(
      dialog?.querySelector('[role="status"][aria-atomic="true"]'),
    ).not.toBeNull();
    // The page behind the sheet holds still, and is let go as it closes.
    expect(document.documentElement.style.overflow).toBe("hidden");

    dialog?.close();
    flushUpdates(page);
    expect(document.documentElement.style.overflow).toBe("");
    expect(dialog?.querySelector(".body")).toBeNull();
    observer.uninstall();
  });

  it("is a GET search form over an address, once scripts run too, with links nowhere", () => {
    const { root } = draw(
      createStoryProvider({
        query: "status=failed&q=birch",
        navigation: createAddressedNavigation(),
      }),
    );
    const form = root.querySelector(".search > form");

    expect(form?.getAttribute("method")).toBe("get");
    expect(
      form?.querySelector<HTMLInputElement>(".ds.query-input-entry")?.name,
    ).toBe("q");
    expect(root.querySelector("a")).toBeNull();
    expect(root.querySelector("details")).toBeNull();
  });

  it("throws as it draws where presets or quick filters name a field the collection lacks", () => {
    expect(() =>
      draw(createStoryProvider(), { presets: { nope: [] } }),
    ).toThrow('the schema has no field "nope" to offer presets for');
    expect(() =>
      draw(createStoryProvider(), { quickFilters: ["nope"] }),
    ).toThrow("nope");
  });

  it("clears every filter as the form in its sheet is reset", async () => {
    const provider = createStoryProvider({ query: "status=failed" });
    const { page, root } = draw(provider);
    root.querySelector<HTMLElement>(".summary")?.click();
    flushUpdates(page);
    const form = root.querySelector<HTMLFormElement>("#sheet-filters");
    if (form === null) throw new Error("expected the sheet's form");
    expect(form.querySelector(":checked")).not.toBeNull();

    await resetForm(form, "a press");

    expect(provider.store.query.state.get().slice.filter).toEqual([]);
    expect(form.querySelector('input[type="checkbox"]:checked')).toBeNull();
    expect(root.querySelector("dialog")?.open).toBe(true);
  });
});
