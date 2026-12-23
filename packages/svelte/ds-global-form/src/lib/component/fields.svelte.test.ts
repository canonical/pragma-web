import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import {
  Bound,
  expectNoAxeViolations,
  NativeValidity,
  readBound,
} from "../../testing/index.js";
import { Form } from "../pattern/Form/index.js";
import { CheckboxField } from "./CheckboxField/index.js";
import { Choices, ChoicesField } from "./ChoicesField/index.js";
import { DateTimeField } from "./DateTimeField/index.js";
import { HiddenField } from "./HiddenField/index.js";
import { RangeField } from "./RangeField/index.js";
import { RichChoices, RichChoicesField } from "./RichChoicesField/index.js";
import { SwitchField } from "./SwitchField/index.js";
import { TextField } from "./TextField/index.js";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C", disabled: true },
];
const card = createRawSnippet(() => ({
  render: () => "<strong>Card</strong>",
}));

describe("stacked field chrome", () => {
  it("wires the label, description, control and error", async () => {
    const page = await render(TextField, {
      id: "root",
      class: "extra",
      style: "color: red",
      name: "email",
      label: "Email",
      description: "Work address",
      error: "Email is required",
      placeholder: "you@example.com",
    });
    const field = page.container.querySelector(".ds.field") as HTMLElement;
    expect(field.id).toBe("root");
    expect(field.className).toBe("ds field extra danger");
    const input = page.container.querySelector("input") as HTMLInputElement;
    const control = input;
    expect(page.container.querySelector(".ds.input.text")?.id).toBe("");
    expect(page.container.querySelector("label")?.getAttribute("for")).toBe(
      input.id,
    );
    expect(input.placeholder).toBe("you@example.com");
    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(
      `${control.id}-description ${control.id}-error`,
    );
    expect(
      page.container.querySelector(".payload > p.ds.field-error")?.textContent,
    ).toBe("Email is required");
  });

  it("labels an optional field by name and puts the description after the control", async () => {
    const page = await render(DateTimeField, {
      name: "when",
      description: "Local",
      isOptional: true,
    });
    expect(page.container.querySelector("label")?.textContent).toBe("when");
    const input = page.container.querySelector("input") as HTMLInputElement;
    expect(input.required).toBe(false);
    expect(input.getAttribute("aria-describedby")).toBe(
      `${input.id}-description`,
    );
    const payload = page.container.querySelector(".payload") as HTMLElement;
    expect(payload.lastElementChild?.className).toBe("ds field-description");
  });

  it("renders nothing while its condition fails", async () => {
    const page = await render(TextField, { name: "x", condition: () => false });
    expect(page.container.querySelector(".ds.field")).toBeNull();
  });

  it("visually hides the label with isLabelHidden while keeping it accessible and axe-clean", async () => {
    const page = await render(TextField, {
      name: "search",
      label: "Search packages",
      isLabelHidden: true,
    });
    const input = page.container.querySelector("input") as HTMLInputElement;
    const label = page.container.querySelector("label") as HTMLLabelElement;
    expect(label.dataset.hidden).toBe("true");
    expect(label.control).toBe(input);
    expect(getComputedStyle(label).position).toBe("absolute");
    expect(getComputedStyle(label).width).toBe("1px");
    await expect
      .element(page.getByLabelText("Search packages"))
      .toBeInTheDocument();
    await expectNoAxeViolations(page.container);
  });
});

describe("toggle field chrome", () => {
  it("binds the checked state and shows a heading with a control label", async () => {
    const page = await render(Bound, {
      of: CheckboxField,
      name: "terms",
      label: "Terms",
      controlLabel: "I accept",
      description: "Read them",
      error: "Required",
      value: false,
    });
    expect(
      page.container.querySelector("span.field-toggle-heading")?.textContent,
    ).toBe("Terms");
    (
      page.getByRole("checkbox", { name: /I accept/ }).element() as HTMLElement
    ).click();
    await expect.poll(() => readBound(page.container)).toBe(true);
    expect(page.container.querySelector(".ds.field-error")?.textContent).toBe(
      "Required",
    );
    expect(page.container.querySelector("input")?.required).toBe(false);
  });

  it("puts a switch label before the control and falls back to the name", async () => {
    const page = await render(SwitchField, { name: "dark" } as never);
    expect(
      page.container.querySelector(".field-toggle-control.label-before"),
    ).not.toBeNull();
    expect(page.container.querySelector("label")?.textContent).toBe("dark");
  });

  it("renders nothing while its condition fails", async () => {
    const page = await render(CheckboxField, {
      name: "x",
      label: "X",
      condition: () => false,
    });
    expect(page.container.querySelector(".ds.field")).toBeNull();
  });

  it("visually hides toggle labels with isLabelHidden while staying accessible and axe-clean", async () => {
    const page = await render(CheckboxField, {
      name: "select",
      label: "Selection",
      controlLabel: "Select row",
      isLabelHidden: true,
    });
    const input = page.container.querySelector("input") as HTMLInputElement;
    const label = page.container.querySelector("label") as HTMLLabelElement;
    const heading = page.container.querySelector(
      "span.field-toggle-heading",
    ) as HTMLElement;
    expect(label.dataset.hidden).toBe("true");
    expect(heading.dataset.hidden).toBe("true");
    expect(label.control).toBe(input);
    await expect.element(page.getByLabelText("Select row")).toBeInTheDocument();
    await expectNoAxeViolations(page.container);
  });
});

describe("Choices", () => {
  it("binds one radio value", async () => {
    const page = await render(Bound, {
      of: Choices,
      name: "size",
      options,
      value: "a",
    });
    (page.getByRole("radio", { name: "B" }).element() as HTMLElement).click();
    await expect.poll(() => readBound(page.container)).toBe("b");
    expect(page.getByRole("radio", { name: "C" }).element()).toBeDisabled();
  });

  it("binds checkbox values in a column layout", async () => {
    const page = await render(Bound, {
      of: Choices,
      name: "size",
      options,
      isMultiple: true,
      layout: "columns",
      columns: 2,
      style: "margin: 0",
    });
    (
      page.getByRole("checkbox", { name: "A" }).element() as HTMLElement
    ).click();
    (
      page.getByRole("checkbox", { name: "B" }).element() as HTMLElement
    ).click();
    (
      page.getByRole("checkbox", { name: "A" }).element() as HTMLElement
    ).click();
    await expect.poll(() => readBound(page.container)).toEqual(["b"]);
    const style = page.container.querySelector("fieldset")?.style;
    expect(style?.getPropertyValue("--choices-columns").trim()).toBe("2");
    expect(style?.margin).toBe("0px");
  });

  it("disables every option of a disabled group", async () => {
    const page = await render(Choices, {
      name: "size",
      options,
      disabled: true,
      layout: "columns",
    });
    expect(page.container.querySelectorAll(".ds.option.disabled")).toHaveLength(
      3,
    );
    expect(
      page.container.querySelector("fieldset")?.hasAttribute("style"),
    ).toBe(false);
  });

  it("wires validity ARIA, rest props and native required on single-choice groups", async () => {
    const page = await render(NativeValidity, {
      fields: [
        {
          inputType: "choices",
          name: "size",
          label: "Size",
          description: "Pick one",
          error: "Pick a size",
          options,
          "data-testid": "size-fieldset",
        } as never,
      ],
    });
    const fieldset = page.container.querySelector(
      '[data-testid="size-fieldset"]',
    ) as HTMLFieldSetElement;
    const alert = page.container.querySelector('[role="alert"]') as HTMLElement;
    expect(fieldset.tagName).toBe("FIELDSET");
    expect(fieldset.getAttribute("role")).toBe("radiogroup");
    expect(fieldset.getAttribute("aria-invalid")).toBe("true");
    expect(fieldset.getAttribute("aria-required")).toBe("true");
    expect(fieldset.getAttribute("aria-errormessage")).toBe(alert.id);
    expect(fieldset.getAttribute("aria-describedby")).toContain(alert.id);

    const form = page.container.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    for (const radio of page.container.querySelectorAll<HTMLInputElement>(
      'input[type="radio"]',
    )) {
      expect(radio.required).toBe(true);
    }
    (page.getByRole("radio", { name: "A" }).element() as HTMLElement).click();
    await expect.poll(() => form.checkValidity()).toBe(true);
    await expectNoAxeViolations(page.container);
  });

  it("forwards validity ARIA to checkboxes and omits aria-required on multiple-choice groups", async () => {
    const valid = await render(ChoicesField, {
      name: "sizes",
      label: "Sizes",
      options,
      isMultiple: true,
    });
    await expectNoAxeViolations(valid.container);

    const invalid = await render(ChoicesField, {
      name: "sizes",
      label: "Sizes",
      options,
      isMultiple: true,
      error: "Pick at least one size",
      "data-testid": "sizes-fieldset",
    });
    const fieldset = invalid.container.querySelector(
      '[data-testid="sizes-fieldset"]',
    ) as HTMLFieldSetElement;
    const alert = invalid.container.querySelector(
      '[role="alert"]',
    ) as HTMLElement;
    expect(fieldset.hasAttribute("role")).toBe(false);
    expect(fieldset.hasAttribute("aria-required")).toBe(false);
    expect(fieldset.hasAttribute("aria-invalid")).toBe(false);
    expect(fieldset.hasAttribute("aria-errormessage")).toBe(false);
    for (const checkbox of invalid.container.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    )) {
      expect(checkbox.required).toBe(false);
      expect(checkbox.getAttribute("aria-invalid")).toBe("true");
      expect(checkbox.getAttribute("aria-errormessage")).toBe(alert.id);
      expect(checkbox.getAttribute("aria-describedby")).toBe(alert.id);
    }
    await expectNoAxeViolations(invalid.container);
  });

  it("has no axe violation as a valid single-choice field", async () => {
    const page = await render(ChoicesField, {
      name: "size",
      label: "Size",
      description: "Pick one",
      options,
    });
    await expectNoAxeViolations(page.container);
  });

  it("renders option descriptions in every layout and wires aria-describedby", async () => {
    const described = [
      { value: "a", label: "A", description: "First choice" },
      ...options.slice(1),
    ];
    for (const layout of ["inline", "columns", "stacked"] as const) {
      const page = await render(Choices, {
        name: "size",
        options: described,
        layout,
      });
      const describedInput = page.container.querySelector(
        'input[value="a"]',
      ) as HTMLInputElement;
      const undescribedInput = page.container.querySelector(
        'input[value="b"]',
      ) as HTMLInputElement;
      const descriptionElements = page.container.querySelectorAll(
        "p.ds.field-description.p",
      );
      expect(descriptionElements).toHaveLength(1);
      expect(descriptionElements[0].textContent).toBe("First choice");
      expect(describedInput.getAttribute("aria-describedby")).toBe(
        descriptionElements[0].id,
      );
      expect(undescribedInput.hasAttribute("aria-describedby")).toBe(false);
      await page.unmount();
    }

    const fieldPage = await render(ChoicesField, {
      name: "size",
      label: "Size",
      options: described,
      layout: "stacked",
    });
    await expectNoAxeViolations(fieldPage.container);
  });

  it("combines option description and group error in checkbox aria-describedby", async () => {
    const described = [
      { value: "a", label: "A", description: "First choice" },
      ...options.slice(1),
    ];
    const valid = await render(ChoicesField, {
      name: "sizes",
      label: "Sizes",
      options: described,
      isMultiple: true,
    });
    const validDescribed = valid.container.querySelector(
      'input[value="a"]',
    ) as HTMLInputElement;
    const validUndescribed = valid.container.querySelector(
      'input[value="b"]',
    ) as HTMLInputElement;
    const validDescription = valid.container.querySelector(
      "p.ds.field-description.p",
    ) as HTMLElement;
    expect(validDescribed.getAttribute("aria-describedby")).toBe(
      validDescription.id,
    );
    expect(validUndescribed.hasAttribute("aria-describedby")).toBe(false);
    await expectNoAxeViolations(valid.container);
    await valid.unmount();

    const invalid = await render(ChoicesField, {
      name: "sizes",
      label: "Sizes",
      options: described,
      isMultiple: true,
      error: "Pick at least one size",
    });
    const alert = invalid.container.querySelector(
      '[role="alert"]',
    ) as HTMLElement;
    const invalidDescribed = invalid.container.querySelector(
      'input[value="a"]',
    ) as HTMLInputElement;
    const invalidUndescribed = invalid.container.querySelector(
      'input[value="b"]',
    ) as HTMLInputElement;
    const invalidDescription = invalid.container.querySelector(
      "p.ds.field-description.p",
    ) as HTMLElement;
    expect(invalidDescribed.getAttribute("aria-describedby")).toBe(
      `${invalidDescription.id} ${alert.id}`,
    );
    expect(invalidUndescribed.getAttribute("aria-describedby")).toBe(alert.id);
    await expectNoAxeViolations(invalid.container);
  });
});

describe("RichChoices", () => {
  it("binds radio and checkbox values with snippet labels", async () => {
    const single = await render(Bound, {
      of: RichChoices,
      name: "plan",
      options: [{ value: "x", label: card }, ...options],
    });
    (
      single.getByRole("radio", { name: "Card" }).element() as HTMLElement
    ).click();
    await expect.poll(() => readBound(single.container)).toBe("x");

    const multiple = await render(Bound, {
      of: RichChoices,
      name: "plan",
      options,
      isMultiple: true,
    });
    (
      multiple.getByRole("checkbox", { name: "A" }).element() as HTMLElement
    ).click();
    await expect.poll(() => readBound(multiple.container)).toEqual(["a"]);
  });

  it("wires validity ARIA, rest props, native required and passes axe", async () => {
    const single = await render(NativeValidity, {
      fields: [
        {
          inputType: "rich-choices",
          name: "plan",
          label: "Plan",
          error: "Pick a plan",
          options,
          "data-testid": "plan-fieldset",
        } as never,
      ],
    });
    const fieldset = single.container.querySelector(
      '[data-testid="plan-fieldset"]',
    ) as HTMLFieldSetElement;
    const alert = single.container.querySelector(
      '[role="alert"]',
    ) as HTMLElement;
    expect(fieldset.getAttribute("role")).toBe("radiogroup");
    expect(fieldset.getAttribute("aria-invalid")).toBe("true");
    expect(fieldset.getAttribute("aria-required")).toBe("true");
    expect(fieldset.getAttribute("aria-errormessage")).toBe(alert.id);
    const form = single.container.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    await expectNoAxeViolations(single.container);

    const validSingle = await render(RichChoicesField, {
      name: "plan",
      label: "Plan",
      options,
    });
    await expectNoAxeViolations(validSingle.container);

    const validMultiple = await render(RichChoicesField, {
      name: "plans",
      label: "Plans",
      options,
      isMultiple: true,
    });
    await expectNoAxeViolations(validMultiple.container);

    const invalidMultiple = await render(RichChoicesField, {
      name: "plans",
      label: "Plans",
      options,
      isMultiple: true,
      error: "Pick at least one plan",
    });
    const multiFieldset = invalidMultiple.container.querySelector(
      "fieldset",
    ) as HTMLFieldSetElement;
    const multiAlert = invalidMultiple.container.querySelector(
      '[role="alert"]',
    ) as HTMLElement;
    expect(multiFieldset.hasAttribute("role")).toBe(false);
    expect(multiFieldset.hasAttribute("aria-required")).toBe(false);
    for (const checkbox of invalidMultiple.container.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    )) {
      expect(checkbox.required).toBe(false);
      expect(checkbox.getAttribute("aria-invalid")).toBe("true");
      expect(checkbox.getAttribute("aria-errormessage")).toBe(multiAlert.id);
      expect(checkbox.getAttribute("aria-describedby")).toBe(multiAlert.id);
    }
    await expectNoAxeViolations(invalidMultiple.container);
  });
});

describe("RangeField", () => {
  it("mirrors the number in a client-only slider, both ways", async () => {
    const page = await render(Bound, {
      of: RangeField,
      name: "volume",
      min: 0,
      max: 10,
      value: 3,
    });
    const slider = page.getByRole("slider", { name: "volume (slider)" });
    await expect.element(slider).toHaveValue("3");
    const element = slider.element() as HTMLInputElement;
    element.value = "8";
    element.dispatchEvent(new Event("input", { bubbles: true }));
    await expect.poll(() => readBound(page.container)).toBe(8);
    await userEvent.fill(page.getByRole("spinbutton"), "20");
    await expect.element(slider).toHaveValue("10");
  });

  it("names the slider explicitly", async () => {
    const page = await render(RangeField, {
      name: "v",
      label: "Volume",
      min: 0,
      max: 1,
      sliderLabel: "Level",
    });
    await expect
      .element(page.getByRole("slider", { name: "Level" }))
      .toBeInTheDocument();
  });

  it("names the slider from the field label rather than a wire-encoded name", async () => {
    const labelled = await render(RangeField, {
      name: "n:budget.riskTolerance/abc123",
      label: "Risk tolerance",
      min: 0,
      max: 100,
    });
    await expect
      .element(
        labelled.getByRole("slider", { name: "Risk tolerance (slider)" }),
      )
      .toBeInTheDocument();
    await expectNoAxeViolations(labelled.container);

    const unlabelled = await render(RangeField, {
      name: "n:budget.riskTolerance/abc123",
      min: 0,
      max: 100,
    });
    await expect
      .element(
        unlabelled.getByRole("slider", {
          name: "budget.riskTolerance (slider)",
        }),
      )
      .toBeInTheDocument();
  });
});

describe("HiddenField", () => {
  it("renders a hidden input with only its id, and nothing when its condition fails", async () => {
    const page = await render(HiddenField, {
      name: "token",
      value: "t",
      error: "Bad",
      isOptional: true,
    });
    const input = page.container.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("t");
    expect(input.id).toMatch(/-token$/);
    for (const attribute of [
      "aria-labelledby",
      "aria-describedby",
      "aria-errormessage",
      "aria-invalid",
      "aria-required",
      "required",
    ])
      expect(input.hasAttribute(attribute)).toBe(false);
    const hidden = await render(HiddenField, {
      name: "token",
      condition: () => false,
    });
    expect(hidden.container.querySelector("input")).toBeNull();
  });
});

describe("Form", () => {
  it("renders the subgrid form and passes native attributes through", async () => {
    const page = await render(Form, {
      method: "post",
      action: "/save",
      class: "side",
    });
    const form = page.container.querySelector("form") as HTMLFormElement;
    expect(form.className).toBe("ds form subgrid side");
    expect(form.method).toBe("post");
    expect(form.getAttribute("action")).toBe("/save");
  });
});
