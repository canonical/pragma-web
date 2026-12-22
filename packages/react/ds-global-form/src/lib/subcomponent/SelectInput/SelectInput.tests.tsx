import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import type { SelectOption } from "../types.js";
import { SelectInput } from "./SelectInput.js";

const options = [
  { label: "Red", value: "red" },
  { label: "Blue", value: "blue" },
  { label: "Green", value: "green" },
];

const groupedOptions: readonly SelectOption[] = [
  { label: "Any", value: "" },
  {
    label: "Citrus",
    options: [
      { label: "Lemon", value: "lemon" },
      { label: "Lime", value: "lime", lang: "en" },
    ],
  },
  {
    label: "Out of season",
    disabled: true,
    options: [{ label: "Fig", value: "fig" }],
  },
];

// These tests render the presentational input with NO FormProvider, proving it
// is usable standalone (outside of a <Form>).
describe("SelectInput (presentational)", () => {
  it("renders a select without a form context", () => {
    render(<SelectInput name="color" options={options} />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("applies the input chrome on the wrapping element", () => {
    render(<SelectInput name="color" options={options} />);
    expect(screen.getByRole("combobox").parentElement).toHaveClass(
      "ds",
      "input",
      "select",
      "chrome",
    );
  });

  it("overlays the chevron icon on a single select", () => {
    const { container } = render(
      <SelectInput name="color" options={options} />,
    );
    const chevron = container.querySelector("svg.chevron");
    expect(chevron).toBeInTheDocument();
    // Decorative: the select's accessible name comes from the Field label.
    expect(chevron).toHaveAttribute("aria-hidden", "true");
  });

  it("omits the chevron on a multiple select", () => {
    const { container } = render(
      <SelectInput name="colors" options={options} multiple />,
    );
    expect(container.querySelector("svg.chevron")).not.toBeInTheDocument();
  });

  it("renders all options", () => {
    render(<SelectInput name="color" options={options} />);
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("supports disabled options", () => {
    const opts = [
      ...options,
      { label: "Disabled", value: "disabled", disabled: true },
    ];
    render(<SelectInput name="color" options={opts} />);
    expect(screen.getByRole("option", { name: "Disabled" })).toBeDisabled();
  });

  it("sets an option's lang when the option names one", () => {
    const languages = [
      { label: "English", value: "en", lang: "en" },
      { label: "français", value: "fr", lang: "fr" },
    ];
    render(<SelectInput name="locale" options={languages} />);
    expect(screen.getByRole("option", { name: "français" })).toHaveAttribute(
      "lang",
      "fr",
    );
  });

  it("leaves lang off options that name none", () => {
    render(<SelectInput name="color" options={options} />);
    expect(screen.getByRole("option", { name: "Red" })).not.toHaveAttribute(
      "lang",
    );
  });

  it("is controllable via value/onChange", () => {
    const onChange = vi.fn();
    render(
      <SelectInput
        name="color"
        options={options}
        value="blue"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("combobox")).toHaveValue("blue");
  });

  it("forwards a ref to the underlying select", () => {
    const ref = createRef<HTMLSelectElement>();
    render(<SelectInput name="color" options={options} ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLSelectElement);
  });

  it("supports the disabled state", () => {
    render(<SelectInput name="color" options={options} disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("renders option groups mixed with flat options, including disabled groups", () => {
    const { container } = render(
      <SelectInput name="fruit" options={groupedOptions} />,
    );
    const groups = container.querySelectorAll("optgroup");
    expect(groups).toHaveLength(2);
    expect(groups[0]).toHaveAttribute("label", "Citrus");
    expect(groups[0]).not.toBeDisabled();
    expect(groups[1]).toHaveAttribute("label", "Out of season");
    expect(groups[1]).toBeDisabled();
    expect(screen.getByRole("option", { name: "Any" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Lime" })).toHaveAttribute(
      "lang",
      "en",
    );
    expect(screen.getAllByRole("option")).toHaveLength(4);
  });

  it("supports multiple selection across option groups", () => {
    render(
      <SelectInput
        name="fruits"
        options={groupedOptions}
        multiple
        value={["lemon", "lime"]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("listbox")).toHaveValue(["lemon", "lime"]);
  });

  it("renders custom children without requiring options", () => {
    const { container } = render(
      <SelectInput name="fruit">
        <optgroup label="Custom">
          <option value="mango">Mango</option>
        </optgroup>
      </SelectInput>,
    );
    expect(container.querySelectorAll("optgroup")).toHaveLength(1);
    expect(screen.getByRole("option", { name: "Mango" })).toBeInTheDocument();
  });

  it("prefers children over options when both are supplied at runtime", () => {
    const { container } = render(
      // @ts-expect-error exercise runtime precedence from JavaScript
      <SelectInput name="fruit" options={options}>
        <optgroup label="Custom">
          <option value="mango">Mango</option>
        </optgroup>
      </SelectInput>,
    );
    expect(container.querySelectorAll("optgroup")).toHaveLength(1);
    expect(screen.getByRole("option", { name: "Mango" })).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Red" }),
    ).not.toBeInTheDocument();
  });

  it("renders an empty select when neither options nor children are provided at runtime", () => {
    // @ts-expect-error exercise missing options/children from JavaScript
    render(<SelectInput name="empty" />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });
});
