import { zodResolver } from "@hookform/resolvers/zod";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { type FieldValues, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { TextField } from "../../component/TextField/index.js";
import { Form } from "./index.js";

describe("Form", () => {
  it("sets noValidate by default and shows react-hook-form errors for empty required fields while keeping requiredness markers", async () => {
    const onSubmit = vi.fn();
    const { container } = render(
      <Form onSubmit={onSubmit}>
        <TextField name="email" label="Email" />
        <button type="submit">Send</button>
      </Form>,
    );

    const form = container.querySelector("form") as HTMLFormElement;
    const input = screen.getByRole("textbox", { name: "Email" });
    const label = screen.getByText("Email").closest("label");

    expect(form.noValidate).toBe(true);
    expect(form).toHaveAttribute("novalidate");
    expect(label).toHaveAttribute("data-required", "true");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toBeRequired();

    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Email is required");
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("lets a schema resolver validate empty required fields when external methods are provided", async () => {
    const schema = z.object({
      email: z.string().min(1, "Enter an email address"),
    });
    const onSubmit = vi.fn();

    function SchemaForm() {
      const methods = useForm<FieldValues>({
        defaultValues: { email: "" },
        resolver: zodResolver<FieldValues, unknown, FieldValues>(schema),
      });
      return (
        <Form methods={methods} onSubmit={onSubmit}>
          <TextField name="email" label="Email" />
          <button type="submit">Send</button>
        </Form>
      );
    }

    const { container } = render(<SchemaForm />);
    const form = container.querySelector("form") as HTMLFormElement;
    expect(form.noValidate).toBe(true);

    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Enter an email address",
      );
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("restores native browser validation when noValidate={false} is passed", () => {
    const { container } = render(
      <Form onSubmit={() => {}} noValidate={false}>
        <TextField name="email" label="Email" />
      </Form>,
    );

    const form = container.querySelector("form") as HTMLFormElement;
    expect(form.noValidate).toBe(false);
    expect(form).not.toHaveAttribute("novalidate");
  });

  it("forwards native form attributes to the form element", () => {
    const { container } = render(
      <Form
        id="contact-form"
        className="custom"
        method="post"
        data-testid="contact"
        onSubmit={() => {}}
      >
        <TextField name="email" label="Email" />
      </Form>,
    );

    const form = screen.getByTestId("contact");
    expect(form).toBe(container.querySelector("form"));
    expect(form).toHaveAttribute("id", "contact-form");
    expect(form).toHaveAttribute("method", "post");
    expect(form).toHaveClass("ds", "form", "subgrid", "custom");
  });
});
