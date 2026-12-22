import { describe, expect, it } from "vitest";
import { createRemoteForm } from "../../../testing/index.js";
import bindRemoteForm from "./bindRemoteForm.js";

type Input = {
  name?: string;
  age?: number;
  agree?: boolean;
  pin?: number;
  tags?: string[];
  budget?: { riskTolerance?: number };
  address?: { city?: string };
  contacts?: { email?: string }[];
};

describe("bindRemoteForm", () => {
  it("reads the remote form's values", () => {
    const form = createRemoteForm<Input>({
      name: "Ada",
      address: { city: "Rye" },
    });
    const owner = bindRemoteForm(form);
    expect(owner.values).toEqual({ name: "Ada", address: { city: "Rye" } });
    expect(owner.getValue?.("address.city")).toBe("Rye");
  });

  it("reads no values as an empty object", () => {
    const form = createRemoteForm<Input>(undefined as never);
    expect(bindRemoteForm(form).values).toEqual({});
  });

  it("writes a value at a nested path in either form", () => {
    const form = createRemoteForm<Input>({});
    const owner = bindRemoteForm(form);
    owner.setValue("contacts.0.email", "a@b.c");
    expect(form.fields.contacts[0].email.value()).toBe("a@b.c");
    owner.setValue("contacts[0].email" as never, "d@e.f" as never);
    expect(owner.getValue?.("contacts.0.email")).toBe("d@e.f");
  });

  it("finds a field by its posted SvelteKit 2 name", () => {
    const form = createRemoteForm<Input>({});
    const owner = bindRemoteForm(form);
    owner.setValue("n:age" as never, 36 as never);
    owner.setValue("b:agree" as never, true as never);
    owner.setValue("i:pin" as never, 12 as never);
    owner.setValue("tags[]" as never, ["a", "b"] as never);
    expect(form.fields.age.value()).toBe(36);
    expect(form.fields.agree.value()).toBe(true);
    expect(form.fields.pin.value()).toBe(12);
    expect(form.fields.tags.value()).toEqual(["a", "b"]);
    expect(owner.getValue?.("n:age" as never)).toBe(36);
    expect(owner.getValue?.("b:agree" as never)).toBe(true);
    expect(owner.getValue?.("i:pin" as never)).toBe(12);
    expect(owner.getValue?.("tags[]" as never)).toEqual(["a", "b"]);
    expect(owner.values).toEqual({
      age: 36,
      agree: true,
      pin: 12,
      tags: ["a", "b"],
    });
  });

  it("finds a field by its posted SvelteKit 3 name with form-id suffixes", () => {
    const form = createRemoteForm<Input>({});
    const owner = bindRemoteForm(form);
    owner.setValue("n:age/abc123" as never, 36 as never);
    owner.setValue("b:agree/abc123" as never, true as never);
    owner.setValue("i:pin/abc123" as never, 4 as never);
    owner.setValue("tags[]/abc123" as never, ["svelte", "kit"] as never);
    owner.setValue("contacts[0].email/abc123" as never, "ada@b.c" as never);
    owner.setValue(
      "n:budget.riskTolerance/12xqxu3/submitIntake" as never,
      5 as never,
    );
    expect(owner.getValue?.("n:age/abc123" as never)).toBe(36);
    expect(owner.getValue?.("b:agree/abc123" as never)).toBe(true);
    expect(owner.getValue?.("i:pin/abc123" as never)).toBe(4);
    expect(owner.getValue?.("tags[]/abc123" as never)).toEqual([
      "svelte",
      "kit",
    ]);
    expect(owner.getValue?.("contacts[0].email/abc123" as never)).toBe(
      "ada@b.c",
    );
    expect(
      owner.getValue?.("n:budget.riskTolerance/12xqxu3/submitIntake" as never),
    ).toBe(5);
    expect(owner.values).toEqual({
      age: 36,
      agree: true,
      pin: 4,
      tags: ["svelte", "kit"],
      contacts: [{ email: "ada@b.c" }],
      budget: { riskTolerance: 5 },
    });
  });

  it("returns a field's first issue for plain and posted names", () => {
    const form = createRemoteForm<Input>({});
    const owner = bindRemoteForm(form);
    expect(owner.getError?.("address.city")).toBeUndefined();
    form.setIssues([
      { message: "Enter a city", path: ["address", "city"] },
      { message: "Too short", path: ["address", "city"] },
      { message: "Must be positive", path: ["age"] },
      { message: "Required", path: ["agree"] },
      { message: "Invalid coordinate", path: ["pin"] },
      { message: "Pick at least one", path: ["tags"] },
      { message: "Invalid email", path: ["contacts", 0, "email"] },
      { message: "Out of range", path: ["budget", "riskTolerance"] },
    ]);
    expect(owner.getError?.("address.city")).toBe("Enter a city");
    expect(owner.getError?.("n:age/abc123" as never)).toBe("Must be positive");
    expect(owner.getError?.("b:agree/abc123" as never)).toBe("Required");
    expect(owner.getError?.("i:pin/abc123" as never)).toBe(
      "Invalid coordinate",
    );
    expect(owner.getError?.("tags[]/abc123" as never)).toBe(
      "Pick at least one",
    );
    expect(owner.getError?.("contacts[0].email/abc123" as never)).toBe(
      "Invalid email",
    );
    expect(
      owner.getError?.("n:budget.riskTolerance/12xqxu3/submitIntake" as never),
    ).toBe("Out of range");
    expect(owner.getError?.("name")).toBeUndefined();
  });
});
