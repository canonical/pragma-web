import type {
  Filters,
  FiltersControl,
} from "@canonical/dataviews-core/bindings";

/** What draws one control of the filters: the control, and what it runs. */
export type FilterControlProps<TKind extends FiltersControl["kind"]> = {
  readonly control: Extract<FiltersControl, { readonly kind: TKind }>;
  readonly filters: Pick<Filters, "choose" | "type" | "match">;
};
