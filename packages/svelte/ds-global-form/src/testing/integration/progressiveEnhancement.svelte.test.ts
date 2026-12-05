import type { ActionResult } from "@sveltejs/kit";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import ActionForm from "../ActionForm.fixtures.svelte";
import createEnhance from "../createEnhance.js";
import { contactSchema } from "../fixtures.js";
import OwnedActionForm from "../OwnedActionForm.fixtures.svelte";
import type { ContactInput } from "../types.js";

/** The action's answer: the posted values, and the messages on a failure. */
type Answer = { values?: ContactInput; errors?: Partial<ContactInput> };

/**
 * Answers as the action that validates with the shared schema does: the
 * values and the messages on a failure, and nothing on a success unless
 * `isKeepingValues` asks for the values.
 */
const createResponder =
  (isKeepingValues = false) =>
  (data: FormData): ActionResult => {
    const values = Object.fromEntries(data);
    const result = contactSchema.safeParse(values);
    if (!result.success) {
      const errors = Object.fromEntries(
        result.error.issues.map((issue) => [
          issue.path.join("."),
          issue.message,
        ]),
      );
      return { type: "failure", status: 400, data: { values, errors } };
    }
    return {
      type: "success",
      status: 200,
      data: isKeepingValues ? { values } : undefined,
    };
  };

const respond = createResponder();

describe("A form posted to a SvelteKit action", () => {
  it("shows the action's values and errors, and keeps the native constraints", async () => {
    const page = await render(ActionForm, {
      form: {
        values: { name: "Ada", email: "" },
        errors: { email: "Email is required" },
      },
    });
    await expect.element(page.getByLabelText("Full name")).toHaveValue("Ada");
    await expect.element(page.getByText("Email is required")).toBeVisible();
    await expect
      .element(page.getByLabelText("Email address"))
      .toHaveAttribute("required");
    await expect
      .element(page.getByLabelText("Email address"))
      .toHaveAttribute("type", "email");
  });

  it("posts nested names as they are without an owner, through enhance", async () => {
    const { enhance, posts } = createEnhance(respond);
    const page = await render(ActionForm, { enhance });
    await userEvent.type(page.getByLabelText("Full name"), "Ada");
    await userEvent.type(page.getByLabelText("Email address"), "ada@b.c");
    await userEvent.type(page.getByLabelText("City"), "Rye");
    await userEvent.type(page.getByLabelText("Contact email"), "g@b.c");
    await page.getByRole("button", { name: "Send" }).click();
    await expect
      .poll(() => posts)
      .toEqual([
        {
          name: "Ada",
          email: "ada@b.c",
          "address.city": "Rye",
          "contacts[0].email": "g@b.c",
        },
      ]);
  });
});

describe("An owner that validates before enhance posts", () => {
  it("shows the owner's message and does not post an invalid form", async () => {
    const { enhance, posts } = createEnhance(respond);
    const page = await render(OwnedActionForm, { enhance });
    await userEvent.type(page.getByLabelText("Email address"), "ada");
    await page.getByRole("button", { name: "Send" }).click();
    await expect.element(page.getByText("Enter a valid email")).toBeVisible();
    expect(posts).toEqual([]);
    await userEvent.clear(page.getByLabelText("Email address"));
    await userEvent.type(
      page.getByLabelText("Email address"),
      "ada@example.com",
    );
    await page.getByRole("button", { name: "Send" }).click();
    await expect
      .poll(() => posts)
      .toEqual([{ name: "", email: "ada@example.com" }]);
  });

  it("is seeded from the action's values and errors", async () => {
    const { enhance } = createEnhance(respond);
    const page = await render(OwnedActionForm, {
      enhance,
      form: {
        values: { name: "Ada", email: "ada" },
        errors: { email: "Enter a valid email" },
      },
    });
    await expect.element(page.getByLabelText("Full name")).toHaveValue("Ada");
    await expect
      .element(page.getByLabelText("Email address"))
      .toHaveValue("ada");
    await expect.element(page.getByText("Enter a valid email")).toBeVisible();
  });

  it("seeds a fresh owner from each answer of the action", async () => {
    const { enhance } = createEnhance(respond);
    const page = await render(OwnedActionForm, { enhance });
    await page.rerender({
      enhance,
      form: {
        values: { name: "Ada", email: "ada@example.org" },
        errors: { email: "That address is taken" },
      },
    });
    await expect
      .element(page.getByLabelText("Email address"))
      .toHaveValue("ada@example.org");
    await expect.element(page.getByText("That address is taken")).toBeVisible();
  });

  it("is replaced by the answer after a successful post, emptied with the form", async () => {
    let page: Awaited<ReturnType<typeof render>>;
    const { enhance, posts, applied } = createEnhance<Answer>(
      respond,
      async (form): Promise<void> => {
        await page.rerender({ enhance, form });
      },
    );
    page = await render(OwnedActionForm, { enhance });
    await userEvent.type(page.getByLabelText("Full name"), "Ada");
    await userEvent.type(
      page.getByLabelText("Email address"),
      "ada@example.com",
    );
    await page.getByRole("button", { name: "Send" }).click();
    await expect.poll(() => applied.length).toBe(1);
    expect(posts).toHaveLength(1);
    await expect.element(page.getByLabelText("Full name")).toHaveValue("");
    await expect.element(page.getByLabelText("Email address")).toHaveValue("");
    expect(page.getByText("Enter a valid email").query()).toBeNull();
  });

  it("keeps the values when the answer has them and the form is not reset", async () => {
    let page: Awaited<ReturnType<typeof render>>;
    const { enhance, posts, applied } = createEnhance<Answer>(
      createResponder(true),
      async (form): Promise<void> => {
        await page.rerender({ enhance, afterPost: "keep", form });
      },
    );
    page = await render(OwnedActionForm, { enhance, afterPost: "keep" });
    await userEvent.type(
      page.getByLabelText("Email address"),
      "ada@example.com",
    );
    await page.getByRole("button", { name: "Send" }).click();
    await expect.poll(() => applied.length).toBe(1);
    expect(posts).toHaveLength(1);
    await expect
      .element(page.getByLabelText("Email address"))
      .toHaveValue("ada@example.com");
    await page.getByRole("button", { name: "Send" }).click();
    await expect.poll(() => posts.length).toBe(2);
  });

  it("shows errors on the emptied form when an owner the answer does not replace is not reset", async () => {
    const { enhance, posts } = createEnhance(respond);
    const page = await render(OwnedActionForm, { enhance });
    await userEvent.type(
      page.getByLabelText("Email address"),
      "ada@example.com",
    );
    await page.getByRole("button", { name: "Send" }).click();
    await expect.poll(() => posts.length).toBe(1);
    await expect.element(page.getByLabelText("Email address")).toHaveValue("");
    await expect.element(page.getByText("Enter a valid email")).toBeVisible();
  });

  it("empties cleanly when an owner the answer does not replace is reset", async () => {
    const { enhance, posts } = createEnhance(respond);
    const page = await render(OwnedActionForm, { enhance, afterPost: "reset" });
    await userEvent.type(page.getByLabelText("Full name"), "Ada");
    await userEvent.type(
      page.getByLabelText("Email address"),
      "ada@example.com",
    );
    await page.getByRole("button", { name: "Send" }).click();
    await expect.poll(() => posts.length).toBe(1);
    await expect.element(page.getByLabelText("Full name")).toHaveValue("");
    await expect.element(page.getByLabelText("Email address")).toHaveValue("");
    expect(page.getByText("Enter a valid email").query()).toBeNull();
  });
});

describe("An owner that validates asynchronously before enhance posts", () => {
  it("stops the submit, then lets enhance post the form submitted again once it is valid", async () => {
    const { enhance, posts } = createEnhance(respond);
    const page = await render(OwnedActionForm, { enhance, isAsync: true });
    await userEvent.type(page.getByLabelText("Email address"), "ada");
    await page.getByRole("button", { name: "Send" }).click();
    await expect.element(page.getByText("Enter a valid email")).toBeVisible();
    await expect.element(page.getByLabelText("Email address")).toHaveFocus();
    expect(posts).toEqual([]);
    await userEvent.clear(page.getByLabelText("Email address"));
    await userEvent.type(
      page.getByLabelText("Email address"),
      "ada@example.com",
    );
    await page.getByRole("button", { name: "Send" }).click();
    await expect
      .poll(() => posts)
      .toEqual([{ name: "", email: "ada@example.com" }]);
  });
});
