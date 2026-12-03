import { describe, expect, it } from "vitest";
import createRemoteForm from "../../../testing/createRemoteForm.svelte.js";
import bindRemoteForm from "./bindRemoteForm.js";

type Input = {
  name?: string;
  age?: number;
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

  it("finds a field by its posted name", () => {
    const form = createRemoteForm<Input>({});
    const owner = bindRemoteForm(form);
    owner.setValue("n:age" as never, 36 as never);
    expect(form.fields.age.value()).toBe(36);
    expect(owner.getValue?.("n:age" as never)).toBe(36);
  });

  it("returns a field's first issue", () => {
    const form = createRemoteForm<Input>({});
    const owner = bindRemoteForm(form);
    expect(owner.getError?.("address.city")).toBeUndefined();
    form.setIssues([
      { message: "Enter a city", path: ["address", "city"] },
      { message: "Too short", path: ["address", "city"] },
    ]);
    expect(owner.getError?.("address.city")).toBe("Enter a city");
    expect(owner.getError?.("name")).toBeUndefined();
  });
});
