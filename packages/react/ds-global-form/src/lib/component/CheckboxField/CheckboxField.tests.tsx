import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { renderWithForm } from "../../../testing/renderWithForm.js";
import { Form } from "../../pattern/Form/index.js";
import { CheckboxField } from "./index.js";

describe("CheckboxField", () => {
  it("renders a checkbox input", () => {
    renderWithForm(<CheckboxField name="agree" label="Agree" />);
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
  });

  it("renders the heading as plain text, not a legend outside a fieldset", () => {
    const { container } = renderWithForm(
      <CheckboxField name="agree" label="Terms" controlLabel="I agree" />,
    );
    expect(container.querySelector("legend")).toBeNull();
    expect(screen.getByText("Terms").tagName).toBe("SPAN");
    expect(
      screen.getByRole("checkbox", { name: "I agree" }),
    ).toBeInTheDocument();
  });

  it("registers with react-hook-form", () => {
    renderWithForm(<CheckboxField name="agree" label="Agree" />);
    expect(screen.getByRole("checkbox")).toHaveAttribute("name", "agree");
  });

  it("applies the component class", () => {
    renderWithForm(<CheckboxField name="agree" label="Agree" />);
    expect(screen.getByRole("checkbox")).toHaveClass("form-checkbox");
  });

  it("supports disabled state", () => {
    renderWithForm(<CheckboxField name="agree" label="Agree" disabled />);
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("supports default checked via form defaultValues", () => {
    renderWithForm(<CheckboxField name="agree" label="Agree" />, {
      formProps: { defaultValues: { agree: true } },
    });
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("keeps the control row a direct child and groups the accessible messages", () => {
    function InvalidField() {
      const methods = useForm({
        errors: {
          agree: { type: "required", message: "Agreement is required" },
        },
      });
      return (
        <Form methods={methods} onSubmit={() => undefined}>
          <CheckboxField
            name="agree"
            label="Agree"
            description="Read the terms"
          />
        </Form>
      );
    }
    const { container } = render(<InvalidField />);
    const field = container.querySelector(".field-toggle");
    const checkbox = screen.getByRole("checkbox", { name: "Agree" });
    const control = field?.querySelector(":scope > .field-toggle-control");
    const payload = field?.querySelector(":scope > .payload");

    expect(control).toContainElement(checkbox);
    expect(payload).toContainElement(screen.getByText("Read the terms"));
    expect(payload).toContainElement(screen.getByText("Agreement is required"));
    expect(checkbox).toHaveAccessibleDescription(
      "Read the terms Agreement is required",
    );
  });

  it("toggles on click", () => {
    renderWithForm(<CheckboxField name="agree" label="Agree" />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });
});
