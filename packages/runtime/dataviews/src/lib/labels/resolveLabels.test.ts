import { describe, expect, it } from "vitest";
import { createCollection } from "../collection/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import resolveLabels from "./resolveLabels.js";

type Machine = { readonly name: string; readonly status: string };

const readName = (machine: Machine): string => machine.name;

const machines = createCollection({
  identify: readName,
  noun: { singular: "machine", plural: "machines" },
  fields: [
    { field: "name", kind: "text" },
    {
      field: "status",
      kind: "choices",
      label: "Status",
      options: ["ready", "broken", 3],
      optionLabels: { ready: "Ready" },
    },
    { field: "config.region", kind: "text", label: "Region" },
  ],
});

const bare = createCollection({
  identify: readName,
  fields: [{ field: "name", kind: "text" }],
});

describe("resolveLabels", () => {
  it.fails("names each field by its label, else by its name", () => {
    const labels = resolveLabels(machines);
    expect(labels.readFieldLabel("status")).toBe("Status");
    expect(labels.readFieldLabel("config.region")).toBe("Region");
    expect(labels.readFieldLabel("name")).toBe("name");
    expect(labels.readFieldLabel("unknown")).toBe("unknown");
  });

  it.fails("names each option by its label, else by its value", () => {
    const labels = resolveLabels(machines);
    expect(labels.readOptionLabel("status", "ready")).toBe("Ready");
    expect(labels.readOptionLabel("status", "broken")).toBe("broken");
    expect(labels.readOptionLabel("status", 3)).toBe("3");
    expect(labels.readOptionLabel("name", "alpha")).toBe("alpha");
  });

  it.fails("takes the collection's noun, or none", () => {
    expect(resolveLabels(machines).noun).toEqual({
      singular: "machine",
      plural: "machines",
    });
    expect(resolveLabels(bare).noun).toBeUndefined();
  });

  it.fails("lets the root's labels override the collection's", () => {
    const labels = resolveLabels(machines, {
      noun: { singular: "machine", plural: "machines", gender: "feminine" },
      fields: { status: "État", "config.region": undefined },
      options: { status: { ready: "Prête", broken: "En panne" } },
    });
    expect(labels.noun?.gender).toBe("feminine");
    expect(labels.readFieldLabel("status")).toBe("État");
    expect(labels.readFieldLabel("config.region")).toBe("Region");
    expect(labels.readOptionLabel("status", "ready")).toBe("Prête");
    expect(labels.readOptionLabel("status", "broken")).toBe("En panne");
  });

  it.fails("names no option of a field that is not a choices field", () => {
    const fields: readonly SchemaFieldDefinition[] = [
      { field: "name", kind: "text" },
    ];
    const open = createCollection({ identify: readName, fields });
    const labels = resolveLabels(open, {
      options: { name: { alpha: "Renamed" } },
    });
    expect(labels.readOptionLabel("name", "alpha")).toBe("alpha");
  });

  it.fails("never names data by what a record inherits", () => {
    const labels = resolveLabels(machines, { fields: {}, options: {} });
    expect(labels.readFieldLabel("constructor")).toBe("constructor");
    expect(labels.readOptionLabel("status", "toString")).toBe("toString");
  });

  it.fails("is frozen", () => {
    expect(Object.isFrozen(resolveLabels(machines))).toBe(true);
  });
});
