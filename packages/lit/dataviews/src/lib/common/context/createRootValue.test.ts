import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../../testing/index.js";
import createRootValue from "./createRootValue.js";

describe("createRootValue", () => {
  it("holds the provider, the English words and the collection's names", () => {
    const provider = createStoryProvider();

    const value = createRootValue(provider);

    expect(value.provider).toBe(provider);
    expect(value.messages.pagination).toBe("Pagination");
    expect(value.names.readFieldLabel("name")).toBe("Host");
  });

  it("takes the messages and the labels it is given over those", () => {
    const value = createRootValue(createStoryProvider(), {
      messages: { pagination: "Pages" },
      labels: { fields: { name: "Hôte" } },
    });

    expect(value.messages.pagination).toBe("Pages");
    expect(value.names.readFieldLabel("name")).toBe("Hôte");
  });

  it("keeps the filter records and the announcer over the same provider", () => {
    const provider = createStoryProvider();
    const first = createRootValue(provider);

    const next = createRootValue(provider, { messages: {} }, first);
    const other = createRootValue(createStoryProvider(), {}, first);

    expect(next).not.toBe(first);
    expect(next.inputs).toBe(first.inputs);
    expect(next.announcer).toBe(first.announcer);
    expect(other.inputs).not.toBe(first.inputs);
  });
});
