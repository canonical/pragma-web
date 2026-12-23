import type {
  Predicate,
  PredicateOperand,
  QueryGroup,
  SchemaFieldDefinition,
  SourceRefusal,
} from "@canonical/dataviews-core";
import type {
  FieldKind,
  PredicateCondition,
  PredicateEdit,
} from "@canonical/dataviews-core/bindings";
import type { ComponentProps, Ref } from "react";
import type { FilterButtonPanelHandle } from "../../../../../../../component/FilterButton/index.js";
import type { PlacedConjunct } from "../../types.js";

/**
 * How a quick filter shows its field: its values as words beside its name,
 * or a filter button opening a panel of controls. Public as
 * `DataViewsQueryBarQuickFilterArrangement`.
 */
export type QuickFilterArrangement = "words" | "button";

/**
 * One word of a quick filter: what it shows, whether the query holds its
 * condition, and the edit choosing it makes. Derived from the query state
 * on every read and never stored.
 */
export type QuickFilterWord = {
  /** The value the word stands for; null for "All". */
  readonly value: PredicateOperand | null;
  readonly label: string;
  readonly current: boolean;
  /** Whether a none-of set of the field holds the value. */
  readonly excluded: boolean;
  /** The edit choosing the word makes; null where it would change nothing. */
  readonly edit: PredicateEdit | null;
};

/** A quick filter's applied values: how many, and the condition they share. */
export type QuickFilterApplied = {
  readonly count: number;
  /** The condition every applied conjunct asserts; absent where they differ. */
  readonly condition?: PredicateCondition | undefined;
};

/**
 * What every panel of a quick filter's button is drawn from: its field,
 * the field's conjuncts as the quick filter reads them, the query group it
 * commits to, and whether its controls carry the wire's names for a form.
 */
export type QuickFilterPanelProps<TKind extends FieldKind> = {
  readonly definition: Extract<SchemaFieldDefinition, { readonly kind: TKind }>;
  /** The field's label. */
  readonly label: string;
  /** The field's conjuncts, each with its place. */
  readonly conjuncts: readonly PlacedConjunct[];
  readonly group: QueryGroup;
  /** Whether each control carries the name the wire spells its clause by. */
  readonly named: boolean;
  /**
   * Hear a commit's outcome: the refusals of the query it asked for, empty
   * when it applied.
   */
  readonly onCommit: (refusals: readonly SourceRefusal[]) => void;
  /** Say why a typed value cannot apply. */
  readonly onInvalid: (message: string) => void;
};

type OwnProps = {
  /** The field it filters, which the schema declares. */
  readonly field: string;
  /** How it shows the field. */
  readonly arrangement: QuickFilterArrangement;
  readonly group: QueryGroup;
  /** Whether the navigation adapter spells hrefs, for its links and form. */
  readonly hasHref: boolean;
  /** Takes its filter button's panel handle, for a host that takes it over. */
  readonly panelRef?: Ref<FilterButtonPanelHandle> | undefined;
  /** Say why a commit was refused; the query stays as it was. */
  readonly onRefused: (refusals: readonly SourceRefusal[]) => void;
  /**
   * Say what a commit did, from the field's conjuncts before it; the bar
   * reads them after it from the query state.
   */
  readonly onCommitted: (field: string, before: readonly Predicate[]) => void;
  /** Say why a typed value cannot apply. */
  readonly onInvalid: (message: string) => void;
};

/**
 * The props of one quick filter: its own, and the native props both its
 * roots take, the words' group and the filter button.
 */
export type QuickFilterProps = OwnProps &
  Omit<
    ComponentProps<"div"> & ComponentProps<"button">,
    keyof OwnProps | "children"
  >;
