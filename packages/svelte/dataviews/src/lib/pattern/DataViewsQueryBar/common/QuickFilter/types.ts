import type {
  QuickFilter,
  QuickFilters,
} from "@canonical/dataviews-core/bindings";

/** A quick filter that opens a panel, by its field's kind. */
export type PanelFilter<
  TKind extends QuickFilter["kind"] = QuickFilter["kind"],
> = Extract<
  QuickFilter,
  { readonly arrangement: "button"; readonly kind: TKind }
>;

/** The commands of the quick filters' machine that their controls call. */
export type QuickFilterCommands = Pick<
  QuickFilters,
  "choose" | "type" | "press"
>;
