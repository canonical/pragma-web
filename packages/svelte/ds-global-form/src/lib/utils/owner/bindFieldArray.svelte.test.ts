import { flushSync } from "svelte";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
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
  it("types its items as the array's items", () => {
    const owner = createFormState<Values>({ defaultValues: { contacts: [] } });
    const contacts = bindFieldArray(owner, "contacts");
    expectTypeOf(contacts.items.at(0)?.value).toEqualTypeOf<
      Contact | undefined
    >();
    // @ts-expect-error -- not an item of the array
    contacts.append("ada@example.com");
  });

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
