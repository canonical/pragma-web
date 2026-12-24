import type {
  QueryBarSheet,
  QueryBarSheetState,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderSheet from "./renderSheet.js";

const MESSAGES = {
  appliedFilters: "Applied filters",
  closeFilters: "Close filters",
  clearAllFilters: "Clear all",
  submitFilters: "Apply filters",
  addFilter: "Add filter",
  goBack: "Back",
  addClause: "Add",
};

const STATE: QueryBarSheetState = {
  focus: null,
  clearHref: "/machines",
  resultsLabel: "Show 3 results",
  walk: { step: "closed", id: "walk:start" },
  filtersId: "sheet:filters",
  clauses: [
    {
      id: "status",
      kind: "filter",
      label: "status is failed",
      removeId: "status:remove",
      removeLabel: "Remove status is failed",
      removeHref: "/machines?page=1",
      refusal: null,
      entry: null,
      parts: [
        {
          id: "status:value",
          part: "value",
          shown: "failed",
          spoken: null,
          condition: null,
        },
      ],
    },
  ],
};

const draw = (props: {
  readonly isOpen: boolean;
  readonly scripted: boolean;
  readonly hasHref?: boolean;
}) => {
  const sheet = { remove: vi.fn(), clear: vi.fn(), cancel: vi.fn(() => true) };
  const onClose = vi.fn();
  const dialog = drawTemplate(
    renderSheet({
      id: "sheet",
      sheet: sheet as unknown as QueryBarSheet,
      state: STATE,
      messages: MESSAGES,
      title: "Filter machines",
      filters: html`<form id="sheet-filters"></form>`,
      filtersFormId: "sheet-filters",
      region: nothing,
      hasHref: false,
      onClose,
      ...props,
    }),
  ).querySelector("dialog");
  if (dialog === null) throw new Error("expected the dialog");
  return { dialog, sheet, onClose };
};

describe("renderSheet", () => {
  it("is a dialog named by its title, with no body while it is closed once scripts run", () => {
    const { dialog } = draw({ isOpen: false, scripted: true });

    expect(dialog.className).toBe("ds data-views-query-bar-sheet");
    expect(dialog.dataset.control).toBe("sheet");
    expect(
      dialog.querySelector(`#${dialog.getAttribute("aria-labelledby")}`)
        ?.textContent,
    ).toBe("Filter machines");
    expect(
      dialog
        .querySelector(".frame.modal > .header > button")
        ?.getAttribute("command"),
    ).toBe("close");
    expect(dialog.querySelector(".body, .footer")).toBeNull();
  });

  it("lists the clauses that apply, each removed by its one control, and clears and closes from its footer", () => {
    const { dialog, sheet, onClose } = draw({ isOpen: true, scripted: true });
    const chip = dialog.querySelector(".body > .chips .ds.query-chip");
    const cancel = new Event("cancel", { cancelable: true });

    chip?.querySelector<HTMLElement>(".remove")?.click();
    dialog.querySelector<HTMLElement>(".footer > .tertiary")?.click();
    dialog.dispatchEvent(cancel);
    dialog.dispatchEvent(new Event("close"));

    expect(chip?.getAttribute("data-control")).toBe("status:remove");
    expect(chip?.querySelector("button.ds.query-chip-segment")).toBeNull();
    expect(
      dialog.querySelector(".body > .ds.data-views-query-bar-add-filter-walk"),
    ).not.toBeNull();
    expect(dialog.querySelector(".body > form")).not.toBeNull();
    expect(dialog.querySelector(".footer > .results")?.textContent).toBe(
      "Show 3 results",
    );
    expect(sheet.remove).toHaveBeenCalledExactlyOnceWith("status");
    expect(sheet.clear).toHaveBeenCalledTimes(1);
    // The walk closed in the sheet's place: the dialog stays.
    expect(cancel.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("draws its body before scripts run: links to remove and to clear, and a submit of the filters form", () => {
    const { dialog } = draw({ isOpen: false, scripted: false, hasHref: true });
    const submit =
      dialog.querySelector<HTMLButtonElement>(".footer > .results");

    expect(dialog.querySelector("a.remove")?.getAttribute("href")).toBe(
      "/machines?page=1",
    );
    expect(
      dialog
        .querySelector(".footer > a.ds.button.tertiary")
        ?.getAttribute("href"),
    ).toBe("/machines");
    expect(
      dialog.querySelector(".ds.data-views-query-bar-add-filter-walk"),
    ).toBeNull();
    expect(submit?.type).toBe("submit");
    expect(submit?.getAttribute("form")).toBe("sheet-filters");
    expect(submit?.textContent).toBe("Apply filters");
  });
});
