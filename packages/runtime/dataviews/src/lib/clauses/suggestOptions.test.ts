import { describe, expect, it } from "vitest";
import { createCollection } from "../collection/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import { declareCapabilities } from "../source/index.js";
import suggestOptions from "./suggestOptions.js";
import type { QueryBarDraft } from "./types.js";

const collection = createCollection({
  identify: (record: { readonly id: string }) => record.id,
  fields: [
    { field: "status", kind: "choices", options: ["ready", "deployed"] },
    { field: "tags", kind: "choices" },
    { field: "memory", kind: "number" },
    { field: "owner", kind: "presence" },
    { field: "name", kind: "text" },
  ],
});

const capabilities = declareCapabilities(collection, {
  filter: {
    status: ["isAny", "isNone"],
    tags: ["isAny"],
    memory: ["gte"],
    owner: ["isSet"],
    name: ["contains"],
  },
});

/** A draft on one field, chosen so far up to its operator and values. */
const draftOn = (
  field: string,
  rest: Partial<Extract<QueryBarDraft, { readonly kind: "predicate" }>> = {},
): QueryBarDraft => ({
  kind: "predicate",
  origin: null,
  field,
  operator: null,
  operands: [],
  ...rest,
});

const base = {
  typed: "",
  schema: collection.schema,
  capabilities,
  messages: resolveMessages(),
  names: resolveLabels(collection),
  facets: { answered: null, latest: null },
  presets: [],
  presetFilter: "",
} as const;

describe("suggestOptions", () => {
  it("offers the fields any operator is offered on, narrowed by what is typed", () => {
    const options = suggestOptions({ ...base, part: "field", draft: null });
    expect(options.map(({ id }) => id)).toEqual([
      "status",
      "tags",
      "memory",
      "owner",
      "name",
    ]);
    expect(options.at(0)).toEqual({
      id: "status",
      label: "status",
      current: false,
      choice: { kind: "field", field: "status" },
    });
    expect(
      suggestOptions({ ...base, part: "field", draft: null, typed: " MEM" }),
    ).toHaveLength(1);
    // The field the chip holds is the current one.
    expect(
      suggestOptions({ ...base, part: "field", draft: draftOn("tags") }).find(
        ({ current }) => current,
      )?.id,
    ).toBe("tags");
  });

  it("offers the declared operators as spoken, with a differing symbol as a hint", () => {
    expect(
      suggestOptions({ ...base, part: "operator", draft: draftOn("status") }),
    ).toEqual([
      {
        id: "isAny",
        label: "is any of",
        hint: ":",
        current: false,
        choice: { kind: "operator", operator: "isAny", operands: null },
      },
      {
        id: "isNone",
        label: "is none of",
        hint: "≠",
        current: false,
        choice: { kind: "operator", operator: "isNone", operands: null },
      },
    ]);
    const presence = suggestOptions({
      ...base,
      part: "operator",
      draft: draftOn("owner", {
        origin: {
          id: "owner__isSet__0",
          ref: { field: "owner", operator: "isSet", nth: 0 },
          held: { field: "owner", operator: "isSet", operands: [false] },
        },
        operator: "isSet",
        operands: [false],
      }),
    });
    expect(
      presence.map(({ id, label, hint, current }) => ({
        id,
        label,
        hint,
        current,
      })),
    ).toEqual([
      {
        id: "isSet:true",
        label: "has a value",
        hint: undefined,
        current: false,
      },
      {
        id: "isSet:false",
        label: "has no value",
        hint: undefined,
        current: true,
      },
    ]);
    // An operator shown in its words takes no hint.
    expect(
      suggestOptions({ ...base, part: "operator", draft: draftOn("name") }).at(
        0,
      )?.hint,
    ).toBeUndefined();
    // Editing a chip, the operator it holds is the current one.
    expect(
      suggestOptions({
        ...base,
        part: "operator",
        draft: draftOn("status", {
          origin: {
            id: "status__isAny__0",
            ref: { field: "status", operator: "isAny", nth: 0 },
            held: { field: "status", operator: "isAny", operands: ["ready"] },
          },
          operator: "isAny",
          operands: ["ready"],
        }),
      }).map(({ current }) => current),
    ).toEqual([true, false]);
    // A symbol typed for an operator narrows to it too.
    expect(
      suggestOptions({
        ...base,
        part: "operator",
        draft: draftOn("status"),
        typed: "!",
      }).map(({ id }) => id),
    ).toEqual(["isNone"]);
    expect(
      suggestOptions({
        ...base,
        part: "operator",
        draft: draftOn("status"),
        typed: "none",
      }).map(({ id }) => id),
    ).toEqual(["isNone"]);
  });

  it("offers each value by its label, found by its label or its value", () => {
    const names = resolveLabels(collection, {
      options: { status: { ready: "Available" } },
    });
    const draft = draftOn("status", { operator: "isAny" });
    const listOffered = (typed: string) =>
      suggestOptions({ ...base, names, part: "value", draft, typed }).map(
        ({ id, label }) => [id, label],
      );
    expect(listOffered("")).toEqual([
      ["ready", "Available"],
      ["deployed", "deployed"],
    ]);
    expect(listOffered("avail")).toEqual([["ready", "Available"]]);
    expect(listOffered("read")).toEqual([["ready", "Available"]]);
  });

  it("offers a choice's options with counts where answered, the held ones current", () => {
    const options = suggestOptions({
      ...base,
      part: "value",
      draft: draftOn("status", { operator: "isAny", operands: ["ready"] }),
      facets: {
        answered: {
          status: {
            kind: "values",
            values: [
              { value: "deployed", count: { kind: "exact", value: 12 } },
            ],
          },
        },
        latest: null,
      },
    });
    expect(options).toEqual([
      {
        id: "ready",
        label: "ready",
        hint: undefined,
        current: true,
        choice: { kind: "value", operand: "ready" },
      },
      {
        id: "deployed",
        label: "deployed",
        hint: "12 items",
        current: false,
        choice: { kind: "value", operand: "deployed" },
      },
    ]);
    // The server's options are what the latest facet lists.
    expect(
      suggestOptions({
        ...base,
        part: "value",
        draft: draftOn("tags", { operator: "isAny" }),
        facets: {
          answered: {
            tags: {
              kind: "values",
              values: [{ value: "ex-gpu", count: { kind: "unknown" } }],
            },
          },
          latest: {
            tags: {
              kind: "values",
              values: [{ value: "ex-gpu", count: { kind: "unknown" } }],
            },
          },
        },
      }).map(({ id, hint }) => ({ id, hint })),
    ).toEqual([{ id: "ex-gpu", hint: undefined }]);
  });

  it("gives no count hint where the answered facet is not a list of values", () => {
    expect(
      suggestOptions({
        ...base,
        part: "value",
        draft: draftOn("status", { operator: "isAny" }),
        facets: {
          answered: { status: { kind: "range", min: null, max: null } },
          latest: null,
        },
      }).map(({ hint }) => hint),
    ).toEqual([undefined, undefined]);
  });

  it("offers nothing for a typed value, the search, or a field the schema lacks", () => {
    const typedValue = { ...base, part: "value" } as const;
    expect(
      suggestOptions({
        ...typedValue,
        draft: draftOn("memory", { operator: "gte" }),
      }),
    ).toEqual([]);
    expect(
      suggestOptions({
        ...base,
        part: "search",
        draft: {
          kind: "search",
          origin: { id: "search", ref: null },
          text: "ex",
        },
      }),
    ).toEqual([]);
    expect(
      suggestOptions({ ...base, part: "operator", draft: draftOn("gone") }),
    ).toEqual([]);
  });

  it("offers a value's presets first, narrowed by what is typed", () => {
    const lastWeek = {
      label: "Last 7 days",
      resolve: () => ({ operator: "gte", operands: ["2026-01-01"] }) as const,
    };
    const presets = [lastWeek, { ...lastWeek, label: "Today" }];
    expect(
      suggestOptions({
        ...base,
        part: "value",
        presets,
        draft: draftOn("memory", { operator: "gte" }),
      }),
    ).toEqual([
      {
        id: "preset:0",
        label: "Last 7 days",
        choice: { kind: "preset", preset: lastWeek },
      },
      {
        id: "preset:1",
        label: "Today",
        choice: { kind: "preset", preset: presets[1] },
      },
    ]);
    expect(
      suggestOptions({
        ...base,
        part: "value",
        typed: "tod",
        presetFilter: "tod",
        presets,
        draft: draftOn("memory", { operator: "gte" }),
      }).map(({ id }) => id),
    ).toEqual(["preset:1"]);
    const listed = suggestOptions({
      ...base,
      part: "value",
      presets,
      draft: draftOn("status", { operator: "isAny" }),
    });
    expect(listed.at(0)?.id).toBe("preset:0");
    expect(listed.length).toBeGreaterThan(2);
  });
});
