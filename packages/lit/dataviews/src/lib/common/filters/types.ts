import type {
  Filters,
  FiltersControl,
} from "@canonical/dataviews-core/bindings";

/** What draws one control of the filters form. */
export type FilterControlProps<TKind extends FiltersControl["kind"]> = {
  readonly control: Extract<FiltersControl, { readonly kind: TKind }>;
  /** What the control runs. */
  readonly filters: Pick<Filters, "choose" | "type" | "match">;
  /**
   * What the ids of the form's elements start with: two forms in one shadow
   * root take two.
   */
  readonly prefix: string;
  /** Whether scripts run the form: links are for before. */
  readonly scripted: boolean;
};

/** A button that is a link until scripts run. */
export type FilterAction = {
  readonly id: string;
  readonly label: string;
  readonly href: string | null;
};
