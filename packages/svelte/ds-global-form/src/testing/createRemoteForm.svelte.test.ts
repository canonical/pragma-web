import { describe, expect, it } from "vitest";
import createRemoteForm from "./createRemoteForm.svelte.js";

type Input = { name?: string; address?: { city?: string } };

describe("createRemoteForm", () => {
  it("reads and writes its input through SvelteKit's field proxy", () => {
    const form = createRemoteForm<Input>({ name: "Ada" });
    expect(form.fields.name.value()).toBe("Ada");
    form.fields.address.city.set("Rye");
    expect(form.fields.value()).toEqual({
      name: "Ada",
      address: { city: "Rye" },
    });
  });

  it("replaces the whole input", () => {
    const form = createRemoteForm<Input>({ name: "Ada" });
    form.fields.set({ name: "Grace" });
    expect(form.fields.value()).toEqual({ name: "Grace" });
  });

  it("reports the issues it is given", () => {
    const form = createRemoteForm<Input>({});
    expect(form.fields.name.issues()).toBeUndefined();
    form.setIssues([{ message: "Taken", path: ["name"] }]);
    expect(form.fields.name.issues()?.at(0)?.message).toBe("Taken");
  });
});
