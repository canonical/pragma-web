import { describe, expect, it } from "vitest";
import { contactSchema } from "./fixtures.js";

describe("contactSchema", () => {
  it("accepts a contact with a valid email", () => {
    expect(
      contactSchema.safeParse({ name: "Ada", email: "ada@example.com" }),
    ).toMatchObject({ success: true });
  });

  it("rejects an invalid email with its message", () => {
    const result = contactSchema.safeParse({ name: "Ada", email: "ada" });
    expect(result.error?.issues.at(0)?.message).toBe("Enter a valid email");
  });
});
