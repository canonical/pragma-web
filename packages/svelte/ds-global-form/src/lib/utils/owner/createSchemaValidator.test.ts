import { describe, expect, it } from "vitest";
import { z } from "zod";
import createFormState from "./createFormState.svelte.js";
import createSchemaValidator from "./createSchemaValidator.js";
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

describe("createSchemaValidator", () => {
  describe("with a Zod schema", () => {
    it("returns no messages for a valid form", () => {
      expect(createSchemaValidator(schema)(valid)).toEqual({});
    });

    it("keys each message by its path joined with dots", () => {
      expect(
        createSchemaValidator(schema)({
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
      expect(createSchemaValidator(strict)({ code: "ab" })).toEqual({
        code: "Too short",
      });
    });

    it("returns a promise of the messages for a schema that validates asynchronously", async () => {
      const remote = z.object({
        name: z
          .string()
          .refine(async (name) => name !== "taken", "That name is taken"),
      });
      const validate = createSchemaValidator(remote);
      const pending = validate({ name: "taken" });
      expect(pending).toBeInstanceOf(Promise);
      await expect(pending).resolves.toEqual({ name: "That name is taken" });
      await expect(validate({ name: "free" })).resolves.toEqual({});
    });

    it("returns the messages at once for a schema that validates synchronously", () => {
      expect(createSchemaValidator(schema)(valid)).not.toBeInstanceOf(Promise);
    });

    it("validates a form owner's values", () => {
      const owner = createFormState({
        validate: createSchemaValidator(schema),
        defaultValues: valid,
        mode: "onChange",
      });
      owner.setValue("name", "");
      expect(owner.errors).toEqual({ name: "Name is required" });
    });
  });

  describe("with a hand-written Standard Schema", () => {
    it("returns no messages for a valid form", () => {
      expect(
        createSchemaValidator(createHandWrittenSchema([]))({ email: "a@b.c" }),
      ).toEqual({});
    });

    it("reads keys from path segments that hold them", () => {
      const validate = createSchemaValidator(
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

    it("resolves to the messages when its validation returns a promise", async () => {
      const pending: StandardSchema<{ email: string }> = {
        "~standard": {
          version: 1,
          vendor: "hand-written",
          validate: async (value) => ({ value: value as { email: string } }),
        },
      };
      await expect(
        createSchemaValidator(pending)({ email: "" }),
      ).resolves.toEqual({});
    });
  });
});
