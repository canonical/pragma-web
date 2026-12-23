import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithForm } from "../../../testing/renderWithForm.js";
import { SelectField } from "./index.js";

const options = [
  { label: "Red", value: "red" },
  { label: "Blue", value: "blue" },
  { label: "Green", value: "green" },
];

// Field-tier tests: the connected component bound to react-hook-form.
describe("SelectField", () => {
  it("renders a select element", () => {
    renderWithForm(<SelectField name="color" options={options} />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("renders all options", () => {
    renderWithForm(<SelectField name="color" options={options} />);
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("registers with react-hook-form", () => {
    renderWithForm(<SelectField name="color" options={options} />);
    expect(screen.getByRole("combobox")).toHaveAttribute("name", "color");
  });

  it("supports disabled options", () => {
    const opts = [
      ...options,
      { label: "Disabled", value: "disabled", disabled: true },
    ];
    renderWithForm(<SelectField name="color" options={opts} />);
    expect(screen.getByRole("option", { name: "Disabled" })).toBeDisabled();
  });

  it("supports disabled state", () => {
    renderWithForm(<SelectField name="color" options={options} disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("changes value on selection", () => {
    renderWithForm(<SelectField name="color" options={options} />);
    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "blue" } });
    expect(select).toHaveValue("blue");
  });

  it("renders grouped options and allows selecting within an optgroup", () => {
    const { container } = renderWithForm(
      <SelectField
        name="fruit"
        label="Fruit"
        options={[
          { label: "Any", value: "" },
          {
            label: "Citrus",
            options: [
              { label: "Lemon", value: "lemon" },
              { label: "Lime", value: "lime" },
            ],
          },
          {
            label: "Out of season",
            disabled: true,
            options: [{ label: "Fig", value: "fig" }],
          },
        ]}
      />,
    );
    expect(container.querySelectorAll("optgroup")).toHaveLength(2);
    const select = screen.getByRole("combobox", { name: "Fruit" });
    fireEvent.change(select, { target: { value: "lime" } });
    expect(select).toHaveValue("lime");
  });

  it("renders custom children inside the select without requiring options", () => {
    const { container } = renderWithForm(
      <SelectField name="fruit" label="Fruit">
        <optgroup label="Berries">
          <option value="blueberry">Blueberry</option>
          <option value="strawberry">Strawberry</option>
        </optgroup>
      </SelectField>,
    );
    expect(container.querySelectorAll("optgroup")).toHaveLength(1);
    const select = screen.getByRole("combobox", { name: "Fruit" });
    fireEvent.change(select, { target: { value: "strawberry" } });
    expect(select).toHaveValue("strawberry");
  });
});
