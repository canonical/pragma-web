import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithForm } from "../../../testing/renderWithForm.js";
import { ChoicesField } from "./index.js";

const options = [
  { label: "Red", value: "red" },
  { label: "Blue", value: "blue" },
  { label: "Green", value: "green" },
];

describe("ChoicesField", () => {
  it("renders radio inputs by default", () => {
    renderWithForm(<ChoicesField name="color" options={options} />);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("renders checkbox inputs when isMultiple", () => {
    renderWithForm(<ChoicesField name="colors" options={options} isMultiple />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("names the group by the field label, rendered outside any legend", () => {
    const { container } = renderWithForm(
      <ChoicesField
        name="color"
        label="Colour"
        description="Pick one"
        options={options}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Colour" });
    expect(group).toHaveAccessibleDescription("Pick one");
    expect(container.querySelector("legend")).toBeNull();
    expect(screen.getByText("Colour").tagName).toBe("SPAN");
  });

  it("wires validity ARIA and native required on single-choice groups", () => {
    const { container } = renderWithForm(
      <ChoicesField name="color" label="Colour" options={options} />,
      {
        formProps: {
          errors: { color: { type: "manual", message: "Pick a colour" } },
        },
      },
    );
    const group = screen.getByRole("radiogroup", { name: "Colour" });
    const alert = screen.getByRole("alert");
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAttribute("aria-required", "true");
    expect(group).toHaveAttribute("aria-errormessage", alert.id);
    expect(group).toHaveAccessibleDescription("Pick a colour");

    const form = container.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeRequired();
    }
    fireEvent.click(screen.getAllByRole("radio")[0]);
    expect(form.checkValidity()).toBe(true);
  });

  it("omits required on optional single-choice groups", () => {
    const { container } = renderWithForm(
      <ChoicesField name="color" label="Colour" options={options} isOptional />,
    );
    const group = screen.getByRole("radiogroup", { name: "Colour" });
    expect(group).not.toHaveAttribute("aria-required");
    expect(group).toHaveAttribute("aria-invalid", "false");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toBeRequired();
    }
    const form = container.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(true);
  });

  it("forwards validity ARIA to checkboxes and omits aria-required on multiple-choice groups", () => {
    renderWithForm(
      <ChoicesField
        name="colors"
        label="Colours"
        options={options}
        isMultiple
      />,
      {
        formProps: {
          errors: {
            colors: { type: "manual", message: "Pick at least one colour" },
          },
        },
      },
    );
    const group = screen.getByRole("group", { name: "Colours" });
    const alert = screen.getByRole("alert");
    expect(group).not.toHaveAttribute("role");
    expect(group).not.toHaveAttribute("aria-required");
    expect(group).not.toHaveAttribute("aria-invalid");
    expect(group).not.toHaveAttribute("aria-errormessage");
    expect(group).toHaveAccessibleDescription("Pick at least one colour");
    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).not.toBeRequired();
      expect(checkbox).toHaveAttribute("aria-invalid", "true");
      expect(checkbox).toHaveAttribute("aria-errormessage", alert.id);
      expect(checkbox).toHaveAttribute("aria-describedby", alert.id);
    }
  });

  it("forwards rest attributes onto the fieldset", () => {
    renderWithForm(
      <ChoicesField
        name="color"
        label="Colour"
        options={options}
        data-testid="colour-fieldset"
      />,
    );
    expect(screen.getByTestId("colour-fieldset").tagName).toBe("FIELDSET");
  });

  it("gives options no aria-describedby pointing at a missing id", () => {
    renderWithForm(
      <ChoicesField name="color" label="Colour" options={options} />,
    );
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toHaveAttribute("aria-describedby");
    }
  });

  it("renders labels for each option", () => {
    renderWithForm(<ChoicesField name="color" options={options} />);
    expect(screen.getByText("Red")).toBeInTheDocument();
    expect(screen.getByText("Blue")).toBeInTheDocument();
    expect(screen.getByText("Green")).toBeInTheDocument();
  });

  it("supports disabled state on all options", () => {
    renderWithForm(<ChoicesField name="color" options={options} disabled />);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeDisabled();
    }
  });

  it("supports per-option disabled", () => {
    const opts = [
      ...options,
      { label: "Disabled", value: "disabled", disabled: true },
    ];
    renderWithForm(<ChoicesField name="color" options={opts} />);
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getAllByRole("radio")[3]).toBeDisabled();
  });

  it("selects a radio option on click", () => {
    renderWithForm(<ChoicesField name="color" options={options} />);
    const radios = screen.getAllByRole("radio");
    fireEvent.click(radios[1]);
    expect(radios[1]).toBeChecked();
    expect(radios[0]).not.toBeChecked();
  });
});
