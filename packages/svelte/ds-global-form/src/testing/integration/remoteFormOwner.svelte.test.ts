import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import createRemoteForm from "../createRemoteForm.svelte.js";
import RemoteOwnedForm from "../RemoteOwnedForm.fixtures.svelte";
import type { RemoteOwnedInput } from "../types.js";

describe("A SvelteKit remote form as a form owner", () => {
  it("binds fields by name, nested and prefixed ones too", async () => {
    const form = createRemoteForm<RemoteOwnedInput>({
      contacts: [{ email: "" }],
    });
    const page = await render(RemoteOwnedForm, { fields: form.fields });
    await userEvent.type(page.getByLabelText("Name"), "Ada");
    await expect.poll(() => form.fields.name.value()).toBe("Ada");
    await userEvent.type(page.getByLabelText("Age"), "36");
    await expect.poll(() => form.fields.age.value()).toBe(36);
    expect(page.getByLabelText("Age").element().getAttribute("name")).toBe(
      "n:age",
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
});
