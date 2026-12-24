import type {
  Filters,
  FiltersControl,
} from "@canonical/dataviews-core/bindings";

/** The commands of the form's machine that its controls call. */
export type FilterCommands = Pick<Filters, "choose" | "type" | "match">;

/** One control of a kind, as the machine lists it. */
export type ControlOf<TKind extends FiltersControl["kind"]> = Extract<
  FiltersControl,
  { readonly kind: TKind }
>;

/** One checkbox of a set, or one radio of a presence field. */
export type FilterOption = ControlOf<"choices">["options"][number];

/** A control that is a link until scripts run, and a button after. */
export type FilterActionData = {
  readonly id: string;
  readonly label: string;
  /** Where it leads until scripts run; left out where it never leads. */
  readonly href?: string | null;
};
