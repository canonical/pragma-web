import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import TanStackForm from "../TanStackForm.fixtures.svelte";

type TanStack = {
  state: { values: Record<string, unknown> };
  setFieldValue: (name: string, value: unknown) => void;
  reset: () => void;
};

/** Renders the fixture and returns the TanStack form it created. */
async function renderTanStackForm(onSubmit = vi.fn()) {
  let form: TanStack | undefined;
  const page = await render(TanStackForm, {
    expose: (created: unknown) => {
      form = created as TanStack;
    },
    onSubmit,
  });
  if (!form) throw new Error("The fixture did not expose its form");
  return { page, form };
}

describe("TanStack Form as a form owner", () => {
  it("is not reactive under runes on its own; bindTanStackForm makes it so", async () => {
    const { page, form } = await renderTanStackForm();
    form.setFieldValue("email", "grace@example.com");
    await expect
      .element(page.getByTestId("owned"))
      .toHaveTextContent("grace@example.com");
    expect(page.getByTestId("direct").element().textContent).toBe(
      "ada@example.com",
    );
    await expect
      .element(page.getByLabelText("Email"))
      .toHaveValue("grace@example.com");
  });

  it("binds fields by name, shows TanStack's errors as it reports them, and resets", async () => {
    const { page, form } = await renderTanStackForm();
    const input = page.getByLabelText("Email");
    const toggleNewsletter = () =>
      (page.getByLabelText("Newsletter").element() as HTMLElement).click();
    expect(page.container.textContent).not.toContain(
      "Enter a valid email address",
    );
    await userEvent.clear(input);
    await userEvent.type(input, "grace");
    await expect.poll(() => form.state.values.email).toBe("grace");
    await expect
      .element(page.getByText("Enter a valid email address"))
      .toBeVisible();
    toggleNewsletter();
    await expect.poll(() => form.state.values.newsletter).toBe(true);
    await page.getByLabelText("Topic").fill("Releases");
    await expect.poll(() => form.state.values.topic).toBe("Releases");
    toggleNewsletter();
    await expect.element(page.getByLabelText("Topic")).not.toBeInTheDocument();
    expect(form.state.values.topic).toBeUndefined();
    form.reset();
    await expect.element(input).toHaveValue("ada@example.com");
  });

  it("shows a schema issue's message, and runs the onBlur validators on blur", async () => {
    const { page, form } = await renderTanStackForm();
    const input = page.getByLabelText("Email");
    await userEvent.clear(input);
    await userEvent.type(input, "grace.hopper@example.com");
    await expect
      .poll(() => form.state.values.email)
      .toBe("grace.hopper@example.com");
    expect(page.container.textContent).not.toContain(
      "Use at most 20 characters",
    );
    await userEvent.tab();
    await expect
      .element(page.getByText("Use at most 20 characters"))
      .toBeVisible();
    expect(page.container.textContent).not.toContain("[object Object]");
  });

  it("binds a nested field by its path, and submits through TanStack", async () => {
    const onSubmit = vi.fn();
    const { page, form } = await renderTanStackForm(onSubmit);
    const city = page.getByLabelText("City");
    await expect.element(city).toHaveValue("Rye");
    await userEvent.clear(city);
    await expect.element(page.getByText("City is required")).toBeVisible();
    (
      page.getByRole("button", { name: "Send" }).element() as HTMLElement
    ).click();
    await expect.poll(() => form.state.values.address).toEqual({ city: "" });
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.type(city, "Ely");
    (
      page.getByRole("button", { name: "Send" }).element() as HTMLElement
    ).click();
    await expect
      .poll(() => onSubmit.mock.calls.at(0)?.at(0))
      .toMatchObject({ address: { city: "Ely" } });
  });
});
