import { createCollection } from "@canonical/dataviews-core";

/** One machine, with the two field names that are hard for a snippet. */
export type Machine = {
  readonly id: string;
  readonly name: string;
  readonly status: "running" | "failed" | "pending";
  /** Named as the table's own prop. */
  readonly label: string;
  /** Read by a dot path. */
  readonly spec: { readonly cores: number };
};

export const machines = createCollection({
  identify: (machine: Machine) => machine.id,
  noun: { singular: "machine", plural: "machines" },
  fields: [
    { field: "name", kind: "text", label: "Host" },
    {
      field: "status",
      kind: "choices",
      label: "Status",
      options: ["running", "failed", "pending"],
    },
    { field: "label", kind: "text", label: "Label" },
    { field: "spec.cores", kind: "number", label: "Cores" },
  ],
});

const STATUSES = ["running", "failed", "pending"] as const;

export const rows: readonly Machine[] = Array.from({ length: 60 }, (_, at) => ({
  id: `m-${at}`,
  name: `node-${String(at).padStart(2, "0")}`,
  status: STATUSES[at % 3] ?? "running",
  label: at % 2 ? "odd" : "even",
  spec: { cores: 2 ** (at % 5) },
}));
