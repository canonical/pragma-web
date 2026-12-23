import { describe, expect, it } from "vitest";
import {
  createManualSource,
  createRecordingNavigation,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import { declareCapabilities } from "../source/index.js";
import spellCommandHref from "./spellCommandHref.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "name", kind: "text" },
    { field: "status", kind: "choices", options: ["failed", "running"] },
  ],
});

/** The query group over a provider with or without a location. */
const readGroup = (href: string | null) => {
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource<{ readonly id: string }>({
      capabilities: declareCapabilities(machines, {
        filter: { status: ["isAny"] },
        search: ["name"],
      }),
    }).source,
    ...(href === null
      ? {}
      : { navigation: createRecordingNavigation({ href }).navigation }),
  });
  return provider.store.query;
};

describe("spellCommandHref", () => {
  it("spells where a command leads, from the query that applies", () => {
    const group = readGroup("/m?status=running&q=web");
    expect(
      spellCommandHref(group, {
        kind: "removePredicate",
        field: "status",
        operator: "isAny",
        nth: 0,
      }),
    ).toBe("/m?q=web&page=1&size=50");
    expect(spellCommandHref(group, { kind: "setSearch", search: "" })).toBe(
      "/m?status=running&page=1&size=50",
    );
  });

  it("carries on a clause the source refused, so the query never widens", () => {
    const group = readGroup("/m?status=running&status__isNone=melted");
    expect(
      spellCommandHref(group, { kind: "setSearch", search: "" }),
    ).toContain("status__isNone=melted");
  });

  it("spells nothing without a location", () => {
    expect(
      spellCommandHref(readGroup(null), { kind: "setSearch", search: "" }),
    ).toBeNull();
  });
});
