import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderPresenceFilter from "./renderPresenceFilter.js";

const CONTROL: Extract<FiltersControl, { readonly kind: "presence" }> = {
  kind: "presence",
  id: "owner:isSet",
  label: "Owner",
  name: null,
  choices: ["any", "set"].map((id) => ({
    id,
    label: id,
    value: id,
    checked: id === "any",
    disabled: false,
    count: null,
  })),
  further: [],
};

const listNames = (scripted: boolean, name: string | null = null) =>
  [
    ...drawTemplate(
      renderPresenceFilter({
        control: { ...CONTROL, name },
        filters: { choose: vi.fn(), type: vi.fn(), match: vi.fn() },
        prefix: "filters",
        scripted,
      }),
    ).querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ].map((radio) => radio.getAttribute("name"));

describe("renderPresenceFilter", () => {
  it("groups its radios under the name a form submits", () => {
    expect(listNames(false, "owner__isSet")).toEqual([
      "owner__isSet",
      "owner__isSet",
    ]);
  });

  it("groups them under one name of its own without an address, once scripts run and not before", () => {
    const names = listNames(true);

    expect(new Set(names).size).toBe(1);
    expect(names).not.toContain(null);
    expect(listNames(false)).toEqual([null, null]);
  });
});
