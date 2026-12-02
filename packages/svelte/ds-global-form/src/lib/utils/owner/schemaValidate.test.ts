import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import createFormState from "./createFormState.svelte.js";
import schemaValidate from "./schemaValidate.js";
import type { StandardSchema, StandardSchemaIssue } from "./types.js";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
  address: z.object({
    city: z.string().min(1, "City is required").max(3, "Too long"),
  }),
  contacts: z.array(z.object({ email: z.string().email("Bad contact") })),
});

const valid = {
  name: "Ada",
  email: "ada@example.com",
  address: { city: "Rye" },
  contacts: [{ email: "grace@example.com" }],
};

/** A Standard Schema written by hand, as any other library implements it. */
function createHandWrittenSchema(
  issues: readonly StandardSchemaIssue[],
): StandardSchema<{ email: string }> {
  return {
    "~standard": {
      version: 1,
      vendor: "hand-written",
      validate: (value) =>
        issues.length ? { issues } : { value: value as { email: string } },
    },
  };
}

describe("schemaValidate", () => {
  describe("with a Zod schema", () => {
    it("returns no messages for a valid form", () => {
      expect(schemaValidate(schema)(valid)).toEqual({});
    });

    it("keys each message by its path joined with dots", () => {
      expect(
        schemaValidate(schema)({
          ...valid,
          name: "",
          address: { city: "" },
          contacts: [{ email: "grace@example.com" }, { email: "nope" }],
        }),
      ).toEqual({
        name: "Name is required",
        "address.city": "City is required",
        "contacts.1.email": "Bad contact",
      });
    });

    it("keeps the first message for a path", () => {
      const strict = z.object({
        code: z.string().min(4, "Too short").regex(/^\d+$/, "Digits only"),
      });
      expect(schemaValidate(strict)({ code: "ab" })).toEqual({
        code: "Too short",
      });
    });

    it("throws a TypeError for a schema that validates asynchronously", () => {
      const remote = z.object({
        name: z.string().refine(async (name) => name !== "taken"),
      });
      expect(() => schemaValidate(remote)({ name: "free" })).toThrow(TypeError);
    });

    it("infers the owner's values from the schema", () => {
      const owner = createFormState({
        validate: schemaValidate(schema),
        defaultValues: valid,
      });
      expectTypeOf(owner.values.address.city).toEqualTypeOf<string>();
      expectTypeOf(owner.values.contacts).toEqualTypeOf<{ email: string }[]>();
    });
  });

  describe("with a hand-written Standard Schema", () => {
    it("returns no messages for a valid form", () => {
      expect(
        schemaValidate(createHandWrittenSchema([]))({ email: "a@b.c" }),
      ).toEqual({});
    });

    it("reads keys from path segments that hold them", () => {
      const validate = schemaValidate(
        createHandWrittenSchema([
          { message: "Bad contact", path: [{ key: "contacts" }, { key: 0 }] },
          { message: "Second", path: ["contacts", 0] },
          { message: "Form-wide" },
        ]),
      );
      expect(validate({ email: "" })).toEqual({
        "contacts.0": "Bad contact",
        "": "Form-wide",
      });
    });

    it("throws a TypeError when its validation returns a promise", () => {
      const pending: StandardSchema<{ email: string }> = {
        "~standard": {
          version: 1,
          vendor: "hand-written",
          validate: async (value) => ({ value: value as { email: string } }),
        },
      };
      expect(() => schemaValidate(pending)({ email: "" })).toThrow(
        "validated asynchronously",
      );
    });
  });
});
