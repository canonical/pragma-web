import type { QuickFilter } from "@canonical/dataviews-core/bindings";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderQuickFilter from "./renderQuickFilter.js";

const BASE = {
  label: "Status",
  applied: 0,
  appliedLabel: null,
  condition: null,
};
const PANEL = {
  ...BASE,
  arrangement: "button",
  hidden: null,
  panelId: "status:panel",
} as const;

const draw = (
  filter: QuickFilter,
  rest: { readonly hasHref?: boolean; readonly scripted?: boolean } = {},
) => {
  const filters = { choose: vi.fn(), type: vi.fn(), press: vi.fn(() => true) };
  const container = drawTemplate(
    renderQuickFilter({
      filter,
      filters,
      hasHref: false,
      isOpen: false,
      scripted: true,
      submitLabel: "Apply",
      onToggle: vi.fn(),
      ...rest,
    }),
  );
  return { container, filters };
};

describe("renderQuickFilter", () => {
  it("draws a field's values as words, each a link before scripts run and a button that chooses after", () => {
    const filter: QuickFilter = {
      ...BASE,
      field: "status",
      arrangement: "words",
      kind: "choices",
      multiple: false,
      words: [
        {
          id: "status:all",
          label: "All",
          current: true,
          excludedLabel: null,
          href: "/m",
        },
        {
          id: "status:failed",
          label: "Failed",
          current: false,
          excludedLabel: null,
          href: "/m?status=failed",
        },
      ],
    };
    const { container, filters } = draw(filter);

    container.querySelectorAll<HTMLElement>("button.word")[1]?.click();

    expect(container.querySelector(".ds.filter-options")).not.toBeNull();
    expect(filters.choose).toHaveBeenCalledExactlyOnceWith("status:failed");
    expect(
      [
        ...draw(filter, { scripted: false }).container.querySelectorAll(
          "a.word",
        ),
      ].map((link) => link.getAttribute("href")),
    ).toEqual(["/m", "/m?status=failed"]);
  });

  it("draws a set's panel: a checkbox for each option with its count, a search, a status and the switch", () => {
    const { container, filters } = draw({
      ...PANEL,
      field: "status",
      kind: "choices",
      legend: "Status is any of",
      search: { id: "status:search", label: "Search statuses", text: "" },
      options: [
        {
          id: "status:failed",
          label: "Failed",
          checked: true,
          disabled: false,
          count: "3",
          name: null,
          value: "failed",
        },
      ],
      emptyText: null,
      status: "1 option",
      switch: { id: "status:switch", label: "Match none of these instead" },
    });
    const panel = container.querySelector(".ds.filter-button-panel > .body");
    const box = panel?.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    const search = panel?.querySelector<HTMLInputElement>('[role="searchbox"]');
    const key = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      cancelable: true,
    });

    box?.dispatchEvent(new Event("change"));
    search?.dispatchEvent(key);
    panel?.querySelector<HTMLElement>(".switch")?.click();

    expect(panel?.querySelector("fieldset")?.className).toBe(
      "ds data-views-quick-filter-choices",
    );
    expect(panel?.querySelector("form")).toBeNull();
    expect(box?.className).toBe("ds form-checkbox");
    expect(box?.checked).toBe(true);
    expect(
      box?.closest("label")?.textContent?.replace(/\s+/g, " ").trim(),
    ).toBe("Failed, 3");
    expect(panel?.querySelector('[role="status"]')?.textContent).toBe(
      "1 option",
    );
    expect(key.defaultPrevented).toBe(true);
    expect(filters.choose.mock.calls).toEqual([
      ["status:failed"],
      ["status:switch"],
    ]);
  });

  it("draws typed values as labelled inputs that tell what is typed, and why it does not apply", () => {
    const { container, filters } = draw({
      ...PANEL,
      field: "cores",
      kind: "number",
      hint: "Whole numbers",
      inputs: [
        {
          id: "cores:gte",
          operator: "gte",
          label: "Cores from",
          value: "4",
          fault: "Not a number.",
          name: null,
        },
      ],
    });
    const input = container.querySelector<HTMLInputElement>(
      '[data-control="cores:gte"]',
    );
    if (input == null) throw new Error("expected the input");

    input.value = "8";
    input.dispatchEvent(new Event("input"));

    expect(
      container.querySelector(".ds.data-views-quick-filter-bounds > .hint")
        ?.textContent,
    ).toBe("Whole numbers");
    expect(input.closest(".ds.input.text.chrome")).not.toBeNull();
    expect(input.getAttribute("inputmode")).toBe("decimal");
    expect(
      container.querySelector(`[id="${input.getAttribute("aria-labelledby")}"]`)
        ?.textContent,
    ).toBe("Cores from");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(container.querySelector(".error")?.textContent).toBe(
      "Not a number.",
    );
    expect(filters.type).toHaveBeenCalledExactlyOnceWith(
      "cores:gte",
      "8",
      true,
    );
  });

  it("makes the panel a GET form over an address, with its hidden fields and its submit until scripts run", () => {
    const filter: QuickFilter = {
      ...PANEL,
      hidden: [{ key: "q", name: "q", value: "a" }],
      field: "owner",
      kind: "presence",
      emptyText: null,
      choices: [
        {
          id: "owner:any",
          label: "Any",
          current: true,
          name: "owner__isSet",
          value: "",
        },
        {
          id: "owner:set",
          label: "Has a value",
          current: false,
          name: "owner__isSet",
          value: "true",
        },
      ],
    };
    const before = draw(filter, {
      hasHref: true,
      scripted: false,
    }).container.querySelector("form");
    const after = draw(filter, { hasHref: true }).container.querySelector(
      "form",
    );

    expect(before?.getAttribute("method")).toBe("get");
    expect(before?.className).toBe("ds data-views-quick-filter-form");
    expect(
      before?.querySelector<HTMLInputElement>('input[type="hidden"]')?.name,
    ).toBe("q");
    expect(before?.querySelector(".apply")?.textContent).toBe("Apply");
    expect(
      [
        ...(before?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ??
          []),
      ].map(({ name, value, checked }) => [name, value, checked]),
    ).toEqual([
      ["owner__isSet", "", true],
      ["owner__isSet", "true", false],
    ]);
    expect(after?.querySelector(".apply, input[type=hidden]")).toBeNull();
    // Once scripts run, only the checked radio takes Tab.
    expect(after?.querySelectorAll('input[tabindex="-1"]')).toHaveLength(1);
  });
});
