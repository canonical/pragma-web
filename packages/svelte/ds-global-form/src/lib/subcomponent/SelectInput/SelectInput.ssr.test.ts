import { render } from "@canonical/svelte-ssr-test";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import { SelectField } from "../../component/SelectField/index.js";
import { Field } from "../../pattern/Field/index.js";
import type { SelectOption } from "../types.js";
import { SelectInput } from "./index.js";

const groupedOptions: readonly SelectOption[] = [
  { value: "", label: "Any" },
  {
    label: "Citrus",
    options: [
      { value: "lemon", label: "Lemon" },
      { value: "lime", label: "Lime", lang: "en" },
    ],
  },
  {
    label: "Out of season",
    disabled: true,
    options: [{ value: "fig", label: "Fig" }],
  },
];

const customChildren = createRawSnippet(() => ({
  render: () =>
    '<optgroup label="Tropical"><option value="mango">Mango</option><option value="papaya">Papaya</option></optgroup>',
}));

describe("SelectInput (SSR)", () => {
  it("renders flat options mixed with optgroups and disabled optgroups", () => {
    const { container } = render(SelectInput, {
      props: { name: "fruit", options: groupedOptions },
    });
    const groups = container.querySelectorAll("optgroup");
    expect(groups).toHaveLength(2);
    expect(groups[0]?.getAttribute("label")).toBe("Citrus");
    expect(groups[0]?.hasAttribute("disabled")).toBe(false);
    expect(groups[1]?.getAttribute("label")).toBe("Out of season");
    expect(groups[1]?.hasAttribute("disabled")).toBe(true);
    expect(container.querySelectorAll("option")).toHaveLength(4);
    expect(
      container.querySelector('option[value="lime"]')?.getAttribute("lang"),
    ).toBe("en");
  });

  it("marks selected options inside optgroups when multiple", () => {
    const { container } = render(SelectInput, {
      props: {
        name: "fruits",
        options: groupedOptions,
        multiple: true,
        value: ["lemon", "lime"],
      },
    });
    expect(
      container
        .querySelector('option[value="lemon"]')
        ?.hasAttribute("selected"),
    ).toBe(true);
    expect(
      container.querySelector('option[value="lime"]')?.hasAttribute("selected"),
    ).toBe(true);
    expect(
      container.querySelector('option[value="fig"]')?.hasAttribute("selected"),
    ).toBe(false);
  });

  it("renders custom children inside SelectInput, SelectField, and Field", () => {
    const input = render(SelectInput, {
      props: { name: "fruit", children: customChildren },
    });
    expect(
      input.container.querySelector("optgroup")?.getAttribute("label"),
    ).toBe("Tropical");
    expect(input.container.querySelectorAll("option")).toHaveLength(2);

    const field = render(SelectField, {
      props: { name: "fruit", label: "Fruit", children: customChildren },
    });
    expect(
      field.container.querySelector("optgroup")?.getAttribute("label"),
    ).toBe("Tropical");

    const routed = render(Field, {
      props: {
        inputType: "select",
        name: "fruit",
        label: "Fruit",
        children: customChildren,
      },
    });
    expect(
      routed.container.querySelector("optgroup")?.getAttribute("label"),
    ).toBe("Tropical");
  });
});
