import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithForm } from "../../../testing/renderWithForm.js";
import { RichChoicesField } from "./index.js";
import { RichChoices } from "./RichChoices.js";

// These tests render the presentational input with NO FormProvider, proving it
// is usable standalone (outside of a <Form>) and driven purely by value/onChange.
const options = [
  { label: "Red", value: "red" },
  { label: "Blue", value: "blue" },
  { label: "Green", value: "green" },
];

describe("RichChoices (presentational)", () => {
  it("renders a fieldset of radio inputs by default", () => {
    const { container } = render(
      <RichChoices name="color" options={options} />,
    );
    expect(container.querySelector("fieldset")).toHaveClass(
      "ds",
      "form-rich-choices",
    );
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("forwards the group ARIA wiring to the fieldset, not the options", () => {
    render(
      <>
        <span id="colour-label">Colour</span>
        <span id="colour-description">Pick one</span>
        <RichChoices
          name="color"
          options={options}
          aria-labelledby="colour-label"
          aria-describedby="colour-description"
        />
      </>,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Colour" }),
    ).toHaveAccessibleDescription("Pick one");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toHaveAttribute("aria-describedby");
    }
  });

  it("renders checkbox inputs when isMultiple", () => {
    render(<RichChoices name="colors" options={options} isMultiple />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("renders a label for each option", () => {
    render(<RichChoices name="color" options={options} />);
    expect(screen.getByText("Red")).toBeInTheDocument();
    expect(screen.getByText("Blue")).toBeInTheDocument();
    expect(screen.getByText("Green")).toBeInTheDocument();
  });

  it("reflects the selected value (single)", () => {
    render(<RichChoices name="color" options={options} value="blue" />);
    const radios = screen.getAllByRole("radio");
    expect(radios[0]).not.toBeChecked();
    expect(radios[1]).toBeChecked();
  });

  it("reflects the selected values (multiple)", () => {
    render(
      <RichChoices
        name="colors"
        options={options}
        isMultiple
        value={["red", "green"]}
      />,
    );
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).not.toBeChecked();
    expect(boxes[2]).toBeChecked();
  });

  it("calls onChange with the option value on click (single)", () => {
    const onChange = vi.fn();
    render(<RichChoices name="color" options={options} onChange={onChange} />);
    fireEvent.click(screen.getAllByRole("radio")[1]);
    expect(onChange).toHaveBeenCalledWith("blue");
  });

  it("toggles a value into the array on click (multiple)", () => {
    const onChange = vi.fn();
    render(
      <RichChoices
        name="colors"
        options={options}
        isMultiple
        value={["red"]}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getAllByRole("checkbox")[2]);
    expect(onChange).toHaveBeenCalledWith(["red", "green"]);
  });

  it("toggles a value out of the array on click (multiple)", () => {
    const onChange = vi.fn();
    render(
      <RichChoices
        name="colors"
        options={options}
        isMultiple
        value={["red", "green"]}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(onChange).toHaveBeenCalledWith(["green"]);
  });

  it("supports disabled state on all options", () => {
    render(<RichChoices name="color" options={options} disabled />);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeDisabled();
    }
  });

  it("supports per-option disabled", () => {
    const opts = [
      ...options,
      { label: "Disabled", value: "disabled", disabled: true },
    ];
    render(<RichChoices name="color" options={opts} />);
    expect(screen.getAllByRole("radio")[3]).toBeDisabled();
  });

  it("spreads rest attributes onto the fieldset and forwards validity ARIA", () => {
    render(
      <RichChoices
        name="color"
        options={options}
        required
        aria-invalid={true}
        aria-required={true}
        aria-errormessage="color-error"
        data-testid="rich-choices-root"
      />,
    );
    const fieldset = screen.getByTestId("rich-choices-root");
    expect(fieldset).toHaveAttribute("role", "radiogroup");
    expect(fieldset).toHaveAttribute("aria-invalid", "true");
    expect(fieldset).toHaveAttribute("aria-required", "true");
    expect(fieldset).toHaveAttribute("aria-errormessage", "color-error");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeRequired();
    }
  });
});

describe("RichChoicesField", () => {
  it("wires validity ARIA and native required on single-choice groups", () => {
    const { container } = renderWithForm(
      <RichChoicesField
        name="plan"
        label="Plan"
        options={options}
        data-testid="plan-fieldset"
      />,
      {
        formProps: {
          errors: { plan: { type: "manual", message: "Pick a plan" } },
        },
      },
    );
    const group = screen.getByRole("radiogroup", { name: "Plan" });
    const alert = screen.getByRole("alert");
    expect(group).toBe(screen.getByTestId("plan-fieldset"));
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAttribute("aria-required", "true");
    expect(group).toHaveAttribute("aria-errormessage", alert.id);
    const form = container.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    fireEvent.click(screen.getAllByRole("radio")[0]);
    expect(form.checkValidity()).toBe(true);
  });

  it("forwards validity ARIA to checkboxes and omits aria-required on multiple-choice groups", () => {
    renderWithForm(
      <RichChoicesField
        name="plans"
        label="Plans"
        options={options}
        isMultiple
      />,
      {
        formProps: {
          errors: { plans: { type: "manual", message: "Pick at least one" } },
        },
      },
    );
    const group = screen.getByRole("group", { name: "Plans" });
    const alert = screen.getByRole("alert");
    expect(group).not.toHaveAttribute("role");
    expect(group).not.toHaveAttribute("aria-required");
    expect(group).not.toHaveAttribute("aria-invalid");
    expect(group).not.toHaveAttribute("aria-errormessage");
    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).not.toBeRequired();
      expect(checkbox).toHaveAttribute("aria-invalid", "true");
      expect(checkbox).toHaveAttribute("aria-errormessage", alert.id);
      expect(checkbox).toHaveAttribute("aria-describedby", alert.id);
    }
  });
});
