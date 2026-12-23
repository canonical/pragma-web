import type {
  QuickFilter,
  QuickFilters,
} from "@canonical/dataviews-core/bindings";
import type { ComponentProps, Ref } from "react";
import type { FilterButtonPanelHandle } from "../../../../../../../component/FilterButton/index.js";

/**
 * How a quick filter shows its field: its values as words beside its name,
 * or a filter button opening a panel of controls. Public as
 * `DataViewsQueryBarQuickFilterArrangement`.
 */
export type QuickFilterArrangement = QuickFilter["arrangement"];

/** A quick filter whose controls stand in a panel. */
export type PanelFilter = Extract<
  QuickFilter,
  { readonly arrangement: "button" }
>;

/**
 * What every panel of a quick filter's button is drawn from: the filter as
 * the quick filters' machine shows it, and the commands its controls run.
 */
export type QuickFilterPanelProps<TFilter extends PanelFilter> = {
  readonly filter: TFilter;
  readonly filters: Pick<
    QuickFilters,
    "choose" | "type" | "press" | "arrive" | "leave"
  >;
};

type OwnProps = {
  /** The filter, as the quick filters' machine shows it. */
  readonly filter: QuickFilter;
  /** The commands its controls run. */
  readonly filters: QuickFilterPanelProps<PanelFilter>["filters"];
  /** Whether the navigation adapter spells hrefs, for its panel's form. */
  readonly hasHref: boolean;
  /** Takes its filter button's panel handle, for a host that takes it over. */
  readonly panelRef?: Ref<FilterButtonPanelHandle> | undefined;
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
