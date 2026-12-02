import { flushSync } from "svelte";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { z } from "zod";
import createFormState from "./createFormState.svelte.js";
import schemaValidate from "./schemaValidate.js";
import type { FormState, FormValues, Path, PathValue } from "./types.js";

type Values = { email?: string; age?: number };

const validate = (values: Readonly<Values>) => ({
  email: values.email ? undefined : "Email is required",
  age: (values.age ?? 0) < 18 ? "Must be at least 18" : undefined,
});

/**
 * Submits a detached form through the owner. Returns whether the browser
 * would have posted it; the post itself is always stopped.
 */
function submit<V extends FormValues>(state: FormState<V>): boolean {
  const form = document.createElement("form");
  document.body.append(form);
  let posted = false;
  form.addEventListener("submit", (event) => {
    state.submit(event);
    posted = !event.defaultPrevented;
    event.preventDefault();
  });
  form.requestSubmit();
  form.remove();
  return posted;
}

describe("createFormState", () => {
  it("holds values from its defaults, and drops a value written as undefined", () => {
    const defaultValues = { email: "ada@example.com", age: 36 };
    const state = createFormState<Values>({ defaultValues });
    state.setValue("email", "grace@example.com");
    state.setValue("age", undefined);
    expect(state.values).toEqual({ email: "grace@example.com" });
    expect(defaultValues).toEqual({ email: "ada@example.com", age: 36 });
  });

  it("starts empty without options, and is valid without a validate function", () => {
    const state = createFormState();
    expect(state.values).toEqual({});
    expect(submit(state)).toBe(true);
    expect(state.errors).toEqual({});
  });

  it("validates on submit only by default, then on every change", () => {
    const state = createFormState<Values>({ validate });
    state.setValue("email", "");
    state.blur("email");
    expect(state.errors).toEqual({});
    expect(state.touched).toEqual({ email: true });
    expect(submit(state)).toBe(false);
    expect(state.isSubmitted).toBe(true);
    expect(state.errors).toEqual({
      email: "Email is required",
      age: "Must be at least 18",
    });
    state.setValue("email", "ada@example.com");
    expect(state.getError("email")).toBeUndefined();
    expect(state.getError("age")).toBe("Must be at least 18");
  });

  it("validates the changed field only in onChange mode", () => {
    const state = createFormState<Values>({ validate, mode: "onChange" });
    state.setValue("email", "");
    expect(state.errors).toEqual({ email: "Email is required" });
  });

  it("validates a field when it is left in onBlur mode", () => {
    const state = createFormState<Values>({ validate, mode: "onBlur" });
    state.setValue("age", 3);
    expect(state.errors).toEqual({});
    state.blur("age");
    expect(state.errors).toEqual({ age: "Must be at least 18" });
    state.setValue("age", 20);
    expect(state.getError("age")).toBe("Must be at least 18");
  });

  it("validates a field once left, then on its every change, in onTouched mode", () => {
    const state = createFormState<Values>({ validate, mode: "onTouched" });
    state.setValue("age", 3);
    expect(state.errors).toEqual({});
    state.blur("age");
    expect(state.errors).toEqual({ age: "Must be at least 18" });
    state.setValue("age", 20);
    expect(state.errors).toEqual({});
  });

  it("calls onSubmit with the values instead of posting a valid form", async () => {
    let finish = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const state = createFormState<Values>({
      defaultValues: { email: "ada@example.com", age: 36 },
      validate,
      onSubmit,
    });
    expect(submit(state)).toBe(false);
    expect(onSubmit).toHaveBeenCalledWith({
      email: "ada@example.com",
      age: 36,
    });
    expect(state.isSubmitting).toBe(true);
    finish();
    await expect.poll(() => state.isSubmitting).toBe(false);
  });

  it("is not submitting after a synchronous onSubmit", () => {
    const onSubmit = vi.fn();
    const state = createFormState({ onSubmit });
    expect(submit(state)).toBe(false);
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(state.isSubmitting).toBe(false);
  });

  it("lets a valid form post natively without onSubmit", () => {
    const state = createFormState<Values>({
      defaultValues: { email: "ada@example.com", age: 36 },
      validate,
    });
    expect(submit(state)).toBe(true);
  });

  it("focuses the first invalid control after a failed submit", async () => {
    const state = createFormState<Values>({ validate });
    const form = document.createElement("form");
    form.innerHTML =
      '<input id="valid" aria-invalid="false"><input id="invalid" aria-invalid="true">';
    document.body.append(form);
    form.addEventListener("submit", (event) => state.submit(event));
    form.requestSubmit();
    await expect.poll(() => document.activeElement?.id).toBe("invalid");
    form.remove();
  });

  it("returns to its defaults on reset, and is reactive throughout", () => {
    const state = createFormState<Values>({
      defaultValues: { email: "ada@example.com" },
      validate,
    });
    const seen: unknown[] = [];
    const stop = $effect.root(() => {
      $effect(() => {
        seen.push([
          state.values.email,
          state.getError("email"),
          state.touched.email,
          state.isSubmitted,
        ]);
      });
    });
    flushSync();
    state.setValue("email", "");
    state.blur("email");
    submit(state);
    flushSync();
    state.reset();
    flushSync();
    expect(seen).toEqual([
      ["ada@example.com", undefined, undefined, false],
      ["", "Email is required", true, true],
      ["ada@example.com", undefined, undefined, false],
    ]);
    expect(state.values).toEqual({ email: "ada@example.com" });
    stop();
  });

  it("shows seeded errors until validation replaces them, and clears them on reset", () => {
    const state = createFormState<Values & { address?: { city?: string } }>({
      defaultValues: { email: "" },
      errors: {
        email: "Taken",
        "address.city": "Unknown city",
        age: undefined,
      },
      validate,
    });
    expect(state.errors).toEqual({
      email: "Taken",
      "address.city": "Unknown city",
    });
    expect(state.getError("address.city")).toBe("Unknown city");
    state.setValue("email", "ada@example.com");
    expect(state.getError("email")).toBe("Taken");
    submit(state);
    expect(state.getError("email")).toBeUndefined();
    state.reset();
    expect(state.errors).toEqual({});
  });
});

type Nested = {
  name?: string;
  address?: { city?: string; zip?: string };
  contacts?: { email: string }[];
};

const nestedSchema = z.object({
  address: z.object({ city: z.string().min(1, "City is required") }),
  contacts: z.array(z.object({ email: z.string().email("Bad contact") })),
});

describe("createFormState with nested names", () => {
  it("types a name as a path and its value as the value there", () => {
    const state = createFormState<Nested>();
    expectTypeOf<Path<Nested>>().toEqualTypeOf<
      | "name"
      | "address"
      | "address.city"
      | "address.zip"
      | "contacts"
      | `contacts.${number}`
      | `contacts.${number}.email`
    >();
    expectTypeOf<PathValue<Nested, "contacts.0.email">>().toEqualTypeOf<
      string | undefined
    >();
    expectTypeOf(state.getValue("address.city")).toEqualTypeOf<
      string | undefined
    >();
    // @ts-expect-error -- not a path of the values
    state.setValue("address.country", "UK");
    // @ts-expect-error -- not the value at the path
    state.setValue("address.city", 3);
  });

  it("writes a nested value, creating the objects along the path", () => {
    const defaultValues: Nested = { address: { zip: "N1" } };
    const state = createFormState<Nested>({ defaultValues });
    state.setValue("address.city", "London");
    expect(state.values).toEqual({ address: { zip: "N1", city: "London" } });
    expect(state.getValue("address.city")).toBe("London");
    expect(defaultValues).toEqual({ address: { zip: "N1" } });
  });

  it("creates an array where the next segment is an index, in both path forms", () => {
    const state = createFormState<Nested>();
    state.setValue("contacts.0.email", "ada@example.com");
    state.setValue(
      "contacts[1].email" as "contacts.1.email",
      "grace@example.com",
    );
    expect(Array.isArray(state.values.contacts)).toBe(true);
    expect(state.values.contacts).toEqual([
      { email: "ada@example.com" },
      { email: "grace@example.com" },
    ]);
    expect(state.getValue("contacts[1].email" as never)).toBe(
      "grace@example.com",
    );
  });

  it("drops a nested value written as undefined, as a hidden field does", () => {
    const state = createFormState<Nested>({
      defaultValues: { address: { city: "London", zip: "N1" } },
    });
    state.setValue("address.city", undefined);
    expect(state.values).toEqual({ address: { zip: "N1" } });
  });

  it("keys errors and touched fields by the dotted path, whichever form names them", () => {
    const state = createFormState<Nested>({
      mode: "onTouched",
      validate: (values) => ({
        "address.city": values.address?.city ? undefined : "City is required",
      }),
    });
    state.blur("address[city]" as never);
    expect(state.touched).toEqual({ "address.city": true });
    expect(state.errors).toEqual({ "address.city": "City is required" });
    expect(state.getError("address.city")).toBe("City is required");
    state.setValue("address.city", "London");
    expect(state.errors).toEqual({});
  });

  it("lines its keys up with schemaValidate's messages", () => {
    const state = createFormState({
      validate: schemaValidate(nestedSchema),
      defaultValues: { address: { city: "" }, contacts: [{ email: "x" }] },
    });
    expect(submit(state)).toBe(false);
    expect(state.errors).toEqual({
      "address.city": "City is required",
      "contacts.0.email": "Bad contact",
    });
    expect(state.getError("contacts.0.email")).toBe("Bad contact");
    expect(state.getError("contacts[0].email" as never)).toBe("Bad contact");
    state.setValue("contacts.0.email", "ada@example.com");
    expect(state.getError("contacts.0.email")).toBeUndefined();
    expect(state.getError("address.city")).toBe("City is required");
  });

  it("validates the fields inside a written branch, in onChange mode", () => {
    const state = createFormState({
      mode: "onChange",
      validate: schemaValidate(nestedSchema),
      defaultValues: {
        address: { city: "Rye" },
        contacts: [] as { email: string }[],
      },
    });
    state.setValue("contacts", [{ email: "x" }, { email: "y" }]);
    expect(state.errors).toEqual({
      "contacts.0.email": "Bad contact",
      "contacts.1.email": "Bad contact",
    });
  });

  it("moves the messages showing inside a written branch with their items", () => {
    const state = createFormState({
      mode: "onBlur",
      validate: schemaValidate(nestedSchema),
      defaultValues: {
        address: { city: "Rye" },
        contacts: [{ email: "x" }, { email: "ada@example.com" }],
      },
    });
    state.blur("contacts.0.email");
    expect(state.errors).toEqual({ "contacts.0.email": "Bad contact" });
    state.setValue("contacts", [{ email: "ada@example.com" }, { email: "x" }]);
    expect(state.errors).toEqual({ "contacts.1.email": "Bad contact" });
    state.setValue("address", { city: "" });
    expect(state.errors).toEqual({ "contacts.1.email": "Bad contact" });
  });

  it("keys the messages of a validate function written in the bracket form by the dotted path", () => {
    const state = createFormState<Nested>({
      validate: () => ({ "contacts[0].email": "Bad contact" }) as never,
    });
    submit(state);
    expect(state.errors).toEqual({ "contacts.0.email": "Bad contact" });
  });
});
