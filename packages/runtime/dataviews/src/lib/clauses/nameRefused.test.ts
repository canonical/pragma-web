import { describe, expect, it } from "vitest";
import { LINKS_COLLECTION } from "../../../testing/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import nameRefused from "./nameRefused.js";

const issue = (parameter: string, field: string | null) =>
  ({ parameter, field, code: "invalid", reason: "no" }) as const;

describe("nameRefused", () => {
  it("names a filter by its field, the search as such, and the rest as spelled", () => {
    const names = resolveLabels(LINKS_COLLECTION);
    const messages = resolveMessages();
    expect(
      nameRefused(issue("status__isNone", "status"), names, messages),
    ).toBe("status");
    expect(nameRefused(issue("q", null), names, messages)).toBe("Search");
    expect(nameRefused(issue("flavour", null), names, messages)).toBe(
      "flavour",
    );
  });
});
