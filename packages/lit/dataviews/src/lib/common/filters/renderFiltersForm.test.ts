import type { Filters, FiltersState } from "@canonical/dataviews-core/bindings";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderFiltersForm from "./renderFiltersForm.js";

const MESSAGES = {
  moreFilters: "More filters",
  linkRefusals: "Not applied from the link",
  submitFilters: "Apply filters",
};

const PRESENCE = {
  kind: "presence",
  id: "owner",
  label: "Owner",
  name: null,
  choices: [],
  further: [],
} as const;

const STATE: FiltersState = {
  focus: null,
  groupId: "filters:group",
  controls: [PRESENCE],
  more: { open: false, controls: [{ ...PRESENCE, id: "pool", label: "Pool" }] },
  refusals: [],
  hidden: null,
};

const draw = (
  state: FiltersState = STATE,
  rest: { readonly className?: string; readonly control?: string } = {},
) => {
  const filters = {
    submit: vi.fn(),
    setMoreOpen: vi.fn(),
    choose: vi.fn(),
  } as unknown as Filters;
  const form = drawTemplate(
    renderFiltersForm({
      filters,
      state,
      label: "Filters",
      messages: MESSAGES,
      id: "filters",
      scripted: true,
      ...rest,
    }),
  ).querySelector("form");
  if (form === null) throw new Error("expected the form");
  return { form, filters };
};

describe("renderFiltersForm", () => {
  it("draws the group named by its label, focusable from code, with each control in order", () => {
    const { form } = draw();
    const group = form.querySelector(":scope > fieldset");

    expect(form.className).toBe("ds data-views-filters scripted");
    expect(form.hasAttribute("method")).toBe(false);
    expect(group?.className).toBe("group");
    expect(group?.getAttribute("tabindex")).toBe("-1");
    expect(group?.getAttribute("data-control")).toBe("filters:group");
    expect(group?.querySelector(":scope > legend")?.textContent).toBe(
      "Filters",
    );
    expect(
      [...form.querySelectorAll("fieldset fieldset legend")].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["Owner", "Pool"]);
    expect(form.querySelector("details.more > fieldset")).not.toBeNull();
  });

  it("is a GET form with its hidden fields and its submit where the address is spelled", () => {
    const { form, filters } = draw({
      ...STATE,
      hidden: [{ key: "q", name: "q", value: "a" }],
    });

    form.dispatchEvent(new Event("submit", { cancelable: true }));

    expect(form.getAttribute("method")).toBe("get");
    expect(form.className).toBe("ds data-views-filters");
    expect(form.querySelector<HTMLInputElement>(":scope > input")?.name).toBe(
      "q",
    );
    expect(form.querySelector(":scope > .submit")?.textContent).toBe(
      "Apply filters",
    );
    expect(filters.submit).toHaveBeenCalledTimes(1);
  });

  it("tells the machine as More filters is pressed, and opens it only as the state says", () => {
    const { form, filters } = draw();
    const pressed = new MouseEvent("click", { cancelable: true });

    form.querySelector("summary")?.dispatchEvent(pressed);

    expect(pressed.defaultPrevented).toBe(true);
    expect(filters.setMoreOpen).toHaveBeenCalledExactlyOnceWith(true);
    expect(form.querySelector("details")?.open).toBe(false);
    expect(
      draw({
        ...STATE,
        more: { open: true, controls: [] },
      }).form.querySelector("details")?.open,
    ).toBe(true);
  });

  it("draws no disclosure without one, the refusals after the group, and what its host adds to its root", () => {
    const { form } = draw(
      {
        ...STATE,
        more: null,
        refusals: [{ id: "status", text: "Status: no.", clear: null }],
      },
      { className: "filters", control: "sheet:filters" },
    );

    expect(form.querySelector("details")).toBeNull();
    expect(
      form.querySelector(
        ":scope > fieldset + .ds.data-views-filters-link-refusals",
      ),
    ).not.toBeNull();
    expect(form.className).toBe("ds data-views-filters scripted filters");
    expect(form.dataset.control).toBe("sheet:filters");
  });
});
