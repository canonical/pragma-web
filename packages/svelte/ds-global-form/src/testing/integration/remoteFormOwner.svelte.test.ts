import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { RemoteOwnedInput } from "../index.js";
import { createRemoteForm, RemoteOwnedForm } from "../index.js";

describe("A SvelteKit remote form as a form owner", () => {
  it("submits empty required fields to the remote form without native validation blocking", async () => {
    const form = createRemoteForm<RemoteOwnedInput>({
      contacts: [{ email: "" }],
    });
    const onsubmit = vi.fn(() => {
      form.setIssues([{ message: "Name is required", path: ["name"] }]);
    });
    const page = await render(RemoteOwnedForm, {
      fields: form.fields,
      onsubmit,
    });
    const element = page.container.querySelector("form") as HTMLFormElement;
    const nameInput = page.getByLabelText("Name").element() as HTMLInputElement;
    expect(element.noValidate).toBe(true);
    expect(nameInput.required).toBe(true);
    expect(nameInput.getAttribute("aria-required")).toBe("true");
    element.requestSubmit();
    expect(onsubmit).toHaveBeenCalledOnce();
    await expect.element(page.getByText("Name is required")).toBeVisible();
  });
  it("binds fields by name, nested and prefixed ones too", async () => {
    const form = createRemoteForm<RemoteOwnedInput>({
      contacts: [{ email: "" }],
    });
    const page = await render(RemoteOwnedForm, { fields: form.fields });
    await userEvent.type(page.getByLabelText("Name"), "Ada");
    await expect.poll(() => form.fields.name.value()).toBe("Ada");
    await userEvent.type(page.getByLabelText("Age"), "36");
    await expect.poll(() => form.fields.age.value()).toBe(36);
    expect(page.getByLabelText("Age").element().getAttribute("name")).toMatch(
      /^n:age(?:\/.+)?$/,
    );
    await userEvent.type(page.getByLabelText("City"), "Rye");
    await expect.poll(() => form.fields.address.city.value()).toBe("Rye");
    await userEvent.type(page.getByLabelText("Contact email"), "a@b.c");
    await expect
      .poll(() => form.fields.contacts[0].email.value())
      .toBe("a@b.c");
  });

  it("shows the remote form's values, conditions and issues", async () => {
    const form = createRemoteForm<RemoteOwnedInput>({});
    const page = await render(RemoteOwnedForm, { fields: form.fields });
    await expect
      .element(page.getByLabelText("Nickname"))
      .not.toBeInTheDocument();
    form.fields.name.set("Ada");
    await expect.element(page.getByLabelText("Name")).toHaveValue("Ada");
    await expect.element(page.getByLabelText("Nickname")).toBeVisible();
    form.setIssues([{ message: "Enter a city", path: ["address", "city"] }]);
    await expect.element(page.getByText("Enter a city")).toBeVisible();
    await expect
      .element(page.getByLabelText("City"))
      .toHaveAttribute("aria-invalid", "true");
  });

  it("binds fields carrying SvelteKit 3 form-id suffixes without writing junk keys", async () => {
    const form = createRemoteForm<RemoteOwnedInput>({
      contacts: [{ email: "" }],
    });
    const page = await render(RemoteOwnedForm, {
      fields: form.fields,
      formId: "12xqxu3/submitIntake",
    });
    await userEvent.type(page.getByLabelText("Name"), "Ada");
    await userEvent.type(page.getByLabelText("Age"), "36");
    await userEvent.type(page.getByLabelText("City"), "Rye");
    await userEvent.type(page.getByLabelText("Contact email"), "a@b.c");
    await expect
      .poll(() => form.fields.value())
      .toEqual({
        name: "Ada",
        age: 36,
        address: { city: "Rye" },
        contacts: [{ email: "a@b.c" }],
      });
    form.setIssues([
      { message: "Must be under 100", path: ["age"] },
      { message: "Bad email", path: ["contacts", 0, "email"] },
    ]);
    await expect.element(page.getByText("Must be under 100")).toBeVisible();
    await expect.element(page.getByText("Bad email")).toBeVisible();
  });
});
