import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import bindFieldArray from "./bindFieldArray.js";
import createFormState from "./createFormState.svelte.js";
import createSchemaValidator from "./createSchemaValidator.js";

type Contact = { email: string };
type Values = { contacts: Contact[]; tags?: string[] };

const ada = { email: "ada@example.com" };
const grace = { email: "grace@example.com" };
const alan = { email: "alan@example.com" };

/** Reads each item's key and email. */
const readItems = (items: readonly { key: string; value: Contact }[]) =>
  items.map(({ key, value }) => [key, value.email]);

describe("bindFieldArray", () => {
  it("gives each item a key that stays with it across move and remove", () => {
    const owner = createFormState<Values>({
      defaultValues: { contacts: [ada, grace, alan] },
    });
    const contacts = bindFieldArray(owner, "contacts");
    expect(readItems(contacts.items)).toEqual([
      ["0", ada.email],
      ["1", grace.email],
      ["2", alan.email],
    ]);
    contacts.move(0, 2);
    expect(readItems(contacts.items)).toEqual([
      ["1", grace.email],
      ["2", alan.email],
      ["0", ada.email],
    ]);
    contacts.remove(1);
    expect(readItems(contacts.items)).toEqual([
      ["1", grace.email],
      ["0", ada.email],
    ]);
    contacts.append(alan);
    expect(readItems(contacts.items)).toEqual([
      ["1", grace.email],
      ["0", ada.email],
      ["3", alan.email],
    ]);
    expect(owner.values.contacts).toEqual([grace, ada, alan]);
  });

  it("gives every item a new key on replace", () => {
    const owner = createFormState<Values>({
      defaultValues: { contacts: [ada] },
    });
    const contacts = bindFieldArray(owner, "contacts");
    expect(readItems(contacts.items)).toEqual([["0", ada.email]]);
    contacts.replace([grace, alan]);
    expect(readItems(contacts.items)).toEqual([
      ["1", grace.email],
      ["2", alan.email],
    ]);
  });

  it("follows a change made elsewhere, such as a reset", () => {
    const owner = createFormState<Values>({
      defaultValues: { contacts: [ada] },
    });
    const contacts = bindFieldArray(owner, "contacts");
    contacts.append(grace);
    expect(readItems(contacts.items)).toEqual([
      ["0", ada.email],
      ["1", grace.email],
    ]);
    owner.reset();
    expect(readItems(contacts.items)).toEqual([["0", ada.email]]);
  });

  it("starts an array where the owner holds none", () => {
    const owner = createFormState<Values>({ defaultValues: { contacts: [] } });
    const tags = bindFieldArray(owner, "tags");
    expect(tags.items).toEqual([]);
    tags.append("svelte");
    expect(owner.values.tags).toEqual(["svelte"]);
  });

  it("writes every change through the owner, so its validation mode applies", () => {
    const setValue = vi.fn();
    const contacts = bindFieldArray<Values, "contacts">(
      { values: { contacts: [ada] }, setValue },
      "contacts",
    );
    contacts.append(grace);
    expect(setValue).toHaveBeenCalledWith("contacts", [ada, grace]);

    const owner = createFormState({
      mode: "onChange",
      validate: createSchemaValidator(
        z.object({
          contacts: z.array(z.object({ email: z.string().email("Bad") })),
        }),
      ),
      defaultValues: { contacts: [ada] },
    });
    bindFieldArray(owner, "contacts").append({ email: "x" });
    expect(owner.errors).toEqual({ "contacts.1.email": "Bad" });
  });

  it("moves the errors and touched fields with their items, as useFieldArray does", () => {
    const validate = vi.fn(() => ({}));
    const owner = createFormState<Values>({
      validate,
      defaultValues: { contacts: [ada, grace, alan] },
      errors: {
        contacts: "Add a teammate",
        "contacts.0.email": "Bad 0",
        "contacts.1.email": "Bad 1",
        "contacts.2.email": "Bad 2",
      },
    });
    owner.blur("contacts.2.email");
    const contacts = bindFieldArray(owner, "contacts");
    contacts.remove(1);
    expect(owner.errors).toEqual({
      contacts: "Add a teammate",
      "contacts.0.email": "Bad 0",
      "contacts.1.email": "Bad 2",
    });
    expect(owner.touched).toEqual({ "contacts.1.email": true });
    contacts.move(1, 0);
    expect(owner.errors).toEqual({
      contacts: "Add a teammate",
      "contacts.0.email": "Bad 2",
      "contacts.1.email": "Bad 0",
    });
    expect(owner.touched).toEqual({ "contacts.0.email": true });
    contacts.append({ email: "" });
    expect(Object.keys(owner.errors)).toHaveLength(3);
    contacts.replace([ada]);
    expect(owner.errors).toEqual({
      contacts: "Add a teammate",
      "contacts.0.email": "Bad 2",
    });
    expect(owner.touched).toEqual({ "contacts.0.email": true });
    expect(validate).not.toHaveBeenCalled();
  });

  it("removes and moves items in an owner that keeps no state under them", () => {
    const setValue = vi.fn();
    const contacts = bindFieldArray<Values, "contacts">(
      { values: { contacts: [ada, grace] }, setValue },
      "contacts",
    );
    contacts.move(0, 1);
    expect(setValue).toHaveBeenLastCalledWith("contacts", [grace, ada]);
    contacts.remove(0);
    expect(setValue).toHaveBeenLastCalledWith("contacts", [grace]);
  });

  it("is reactive: an effect reading the items runs again on each change", () => {
    const owner = createFormState<Values>({
      defaultValues: { contacts: [ada] },
    });
    const contacts = bindFieldArray(owner, "contacts");
    const seen: number[] = [];
    const stop = $effect.root(() => {
      $effect(() => {
        seen.push(contacts.items.length);
      });
    });
    flushSync();
    contacts.append(grace);
    flushSync();
    contacts.remove(0);
    flushSync();
    expect(seen).toEqual([1, 2, 1]);
    stop();
  });
});
