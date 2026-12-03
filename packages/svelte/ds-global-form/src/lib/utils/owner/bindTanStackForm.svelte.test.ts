import { FormApi } from "@tanstack/svelte-form";
import { flushSync } from "svelte";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { z } from "zod";
import bindTanStackForm from "./bindTanStackForm.js";

type Values = {
  email: string;
  address: { city: string };
  contacts: { email: string }[];
};

const defaultValues: Values = {
  email: "ada@example.com",
  address: { city: "Rye" },
  contacts: [{ email: "grace@example.com" }],
};

/** Creates and mounts a TanStack form validated by Zod schemas. */
function createTanStackForm(onSubmit = vi.fn()) {
  const form = new FormApi({
    defaultValues,
    validators: {
      onChange: z.object({
        email: z.string().includes("@", "Enter a valid email address"),
        address: z.object({ city: z.string().min(1, "City is required") }),
        contacts: z.array(
          z.object({ email: z.string().includes("@", "Bad contact") }),
        ),
      }),
      onBlur: z.object({
        email: z.string().max(20, "Use at most 20 characters"),
        address: z.object({ city: z.string() }),
        contacts: z.array(z.object({ email: z.string() })),
      }),
    },
    onSubmit: ({ value }) => onSubmit(value),
  });
  form.mount();
  return form;
}

describe("bindTanStackForm", () => {
  it("types the owner's values as the form's", () => {
    const owner = bindTanStackForm(createTanStackForm());
    expectTypeOf(owner.values).toEqualTypeOf<Values>();
    expectTypeOf(owner.getValue?.("address.city")).toEqualTypeOf<
      string | undefined
    >();
  });

  it("reads and writes values, nested ones in both path forms", () => {
    const form = createTanStackForm();
    const owner = bindTanStackForm(form);
    expect(owner.getValue?.("address.city")).toBe("Rye");
    expect(owner.getValue?.("contacts[0].email" as never)).toBe(
      "grace@example.com",
    );
    owner.setValue("contacts.0.email", "alan@example.com");
    owner.setValue("address.city", "Ely");
    expect(form.state.values.contacts).toEqual([{ email: "alan@example.com" }]);
    expect(owner.values.address).toEqual({ city: "Ely" });
  });

  it("is reactive: an effect reading the owner runs again on a change", () => {
    const form = createTanStackForm();
    const owner = bindTanStackForm(form);
    const seen: unknown[] = [];
    const stop = $effect.root(() => {
      $effect(() => {
        seen.push([owner.values.email, owner.getValue?.("address.city")]);
      });
    });
    flushSync();
    form.setFieldValue("address.city", "Ely");
    flushSync();
    expect(seen).toEqual([
      ["ada@example.com", "Rye"],
      ["ada@example.com", "Ely"],
    ]);
    stop();
  });

  it("shows a schema issue's message, for a nested field too", () => {
    const owner = bindTanStackForm(createTanStackForm());
    owner.setValue("email", "ada");
    owner.setValue("contacts.0.email", "grace");
    expect(owner.getError?.("email")).toBe("Enter a valid email address");
    expect(owner.getError?.("contacts.0.email")).toBe("Bad contact");
    expect(owner.getError?.("address.city")).toBeUndefined();
  });

  it("shows a validator's string as it is", () => {
    const form = new FormApi({
      defaultValues: { email: "" },
      validators: {
        onChange: ({ value }) =>
          value.email ? undefined : { fields: { email: "Required" } },
      },
    });
    form.mount();
    const owner = bindTanStackForm(form);
    owner.setValue("email", "");
    expect(owner.getError?.("email")).toBe("Required");
  });

  it("marks a field blurred and runs the onBlur validators", async () => {
    const form = createTanStackForm();
    const owner = bindTanStackForm(form);
    owner.setValue("email", "grace.hopper@example.com");
    expect(owner.getError?.("email")).toBeUndefined();
    owner.blur?.("email");
    await vi.waitFor(() =>
      expect(owner.getError?.("email")).toBe("Use at most 20 characters"),
    );
    expect(form.getFieldMeta("email")?.isBlurred).toBe(true);
  });

  it("submits through handleSubmit instead of posting", async () => {
    const onSubmit = vi.fn();
    const owner = bindTanStackForm(createTanStackForm(onSubmit));
    const event = new SubmitEvent("submit", { cancelable: true });
    owner.submit?.(event);
    expect(event.defaultPrevented).toBe(true);
    await vi.waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(defaultValues),
    );
  });

  it("does not submit an invalid form", async () => {
    const onSubmit = vi.fn();
    const owner = bindTanStackForm(createTanStackForm(onSubmit));
    owner.setValue("address.city", "");
    owner.submit?.(new SubmitEvent("submit", { cancelable: true }));
    await vi.waitFor(() =>
      expect(owner.getError?.("address.city")).toBe("City is required"),
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("resets the form", () => {
    const form = createTanStackForm();
    const owner = bindTanStackForm(form);
    owner.setValue("email", "grace@example.com");
    owner.reset();
    expect(form.state.values.email).toBe("ada@example.com");
  });
});
