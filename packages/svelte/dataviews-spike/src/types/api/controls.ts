/** The parts beside a renderer. Each reads the enclosing root. */
import type {
  PredicateOperand,
  PredicateOperator,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { HTMLAnchorAttributes } from "svelte/elements";
import type { Mounted, NativeProps, Options, Part } from "./component.js";
import type { ProviderProps } from "./root.js";

/** What a `link` snippet spreads on the link it draws. */
export type LinkProps = Pick<
  HTMLAnchorAttributes,
  "href" | "class" | "aria-current" | "onclick" | "children"
>;

/** Names a part takes from its `label`, so no attribute can contradict it. */
type Naming = "label" | "aria-label" | "aria-labelledby";

type LabelProps = {
  /** The part's name; its message by default. */
  label?: string;
};

export type DataViewsActionBarProps = LabelProps & {
  /** The count of selected rows by default; null shows none. */
  indicator?: Snippet | null;
  /** The actions, each reading the selection as it is activated. */
  children?: Snippet;
} & NativeProps<"fieldset", Naming | "role">;

export type DataViewsFiltersProps = LabelProps & {
  /** The fields shown by default, in order; all of them when left out. */
  primary?: readonly string[];
} & NativeProps<"form", Naming | "method" | "onsubmit">;

export type DataViewsSavedViewsProps = LabelProps &
  NativeProps<"fieldset", Naming | "role" | "aria-busy">;

export type DataViewsSearchProps = LabelProps &
  NativeProps<
    "input",
    Naming | "type" | "name" | "value" | "defaultValue" | "oninput" | "form"
  >;

export type DataViewsSortPanelProps = LabelProps &
  NativeProps<"section", Naming | "tabindex">;

/** Placed beside the renderer, not in it. */
export type DataViewsPaginationProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = ProviderProps<TFields, TRow> &
  LabelProps & {
    /** The page sizes offered; 50, 75 and 100 by default. */
    sizes?: readonly number[];
    /** Draws each page link, for a router that needs its own component. */
    link?: Snippet<[LinkProps]>;
  } & NativeProps<"nav", Naming | "role">;

/** A named value the query bar offers first, resolved when committed. */
export type DataViewsQueryBarPreset = {
  readonly label: string;
  readonly resolve: () => {
    readonly operator: PredicateOperator;
    readonly operands: readonly PredicateOperand[];
  };
};

export type DataViewsQueryBarQuickFilterArrangement = "words" | "button";

export type DataViewsQueryBarQuickFilter = {
  readonly field: string;
  readonly arrangement: DataViewsQueryBarQuickFilterArrangement;
};

export type DataViewsQueryBarProps = LabelProps & {
  /** The fields shown as quick filters beside the bar, in order. */
  quickFilters?: readonly (string | DataViewsQueryBarQuickFilter)[];
  /** Named values per field, offered first. */
  presets?: { readonly [field: string]: readonly DataViewsQueryBarPreset[] };
} & NativeProps<"div", "label" | "role">;

export type DataViewsActionBarComponent = Part<DataViewsActionBarProps>;
export type DataViewsFiltersComponent = Part<DataViewsFiltersProps>;
export type DataViewsSavedViewsComponent = Part<DataViewsSavedViewsProps>;
export type DataViewsSearchComponent = Part<DataViewsSearchProps>;
export type DataViewsSortPanelComponent = Part<DataViewsSortPanelProps>;
export type DataViewsPaginationComponent = new <
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  options: Options<DataViewsPaginationProps<TFields, TRow>>,
) => Mounted<DataViewsPaginationProps<TFields, TRow>>;
export type DataViewsQueryBarComponent = Part<DataViewsQueryBarProps>;
