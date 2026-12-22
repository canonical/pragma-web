import { createCollection } from "@canonical/dataviews-core";

export type Block = {
  readonly id: string;
  readonly name: string;
  readonly kind: "component" | "subcomponent" | "pattern" | "layout" | "group";
  readonly tier: string;
  readonly summary: string;
  readonly implementations: number;
  readonly libraries: readonly string[];
};

/** The blocks of the design-system graph, with who implements them. */
export const blocks = createCollection({
  fields: [
    { field: "name", kind: "text" },
    {
      field: "kind",
      kind: "choices",
      options: ["component", "subcomponent", "pattern", "layout", "group"],
    },
    { field: "tier", kind: "choices" },
    { field: "implementations", kind: "number", min: 0 },
    { field: "summary", kind: "text" },
  ],
  identify: (block: Block) => block.id,
});
