import { fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithForm } from "../../../testing/renderWithForm.js";
import { Form } from "../../pattern/Form/index.js";
import { HiddenField } from "./index.js";

describe("HiddenField", () => {
  it("renders a hidden input", () => {
    const { container } = renderWithForm(<HiddenField name="secret" />);
    expect(container.querySelector('input[type="hidden"]')).toBeInTheDocument();
  });

  it("registers with react-hook-form", () => {
    const { container } = renderWithForm(<HiddenField name="secret" />);
    expect(container.querySelector('input[type="hidden"]')).toHaveAttribute(
      "name",
      "secret",
    );
  });

  it("carries no ARIA references, as nothing labels or describes it", () => {
    const { container } = renderWithForm(<HiddenField name="secret" />);
    const input = container.querySelector('input[type="hidden"]');
    expect(input).toHaveAttribute("id");
    expect(input).not.toHaveAttribute("aria-labelledby");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("receives default value from the form", () => {
    const { container } = renderWithForm(<HiddenField name="secret" />, {
      formProps: { defaultValues: { secret: "hidden-value" } },
    });
    expect(container.querySelector('input[type="hidden"]')).toHaveValue(
      "hidden-value",
    );
  });

  it("does not block form submission when empty", async () => {
    const onSubmit = vi.fn();
    const { container } = render(
      <Form onSubmit={onSubmit}>
        <HiddenField name="secret" />
        <button type="submit">Send</button>
      </Form>,
    );
    const input = container.querySelector('input[type="hidden"]');
    expect(input).not.toHaveAttribute("required");
    expect(input).not.toHaveAttribute("isOptional");

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ secret: "" }, expect.anything());
    });
  });
});
