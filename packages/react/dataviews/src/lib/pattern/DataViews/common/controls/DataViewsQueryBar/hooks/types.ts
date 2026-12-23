/** The query bar's hook types: each hook's props and result. */

import type {
  Count,
  DataViewsProvider,
  Facet,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  QueryBar,
  QueryBarConfig,
  QueryBarState,
  QuickFilter,
  QuickFilters,
  QuickFiltersConfig,
} from "@canonical/dataviews-core/bindings";
import type { RefCallback, RefObject } from "react";
import type { AnnouncerHandle } from "../../../../../../common/index.js";
import type { FilterButtonPanelHandle } from "../../../../../../component/FilterButton/index.js";
import type {
  MachineScope,
  UseAnsweredFacetsResult,
  UseMergedRefResult,
} from "../../../../../../hooks/index.js";
import type { ContextOptions } from "../../../../types.js";

/** What says an outcome once its result lands: the provider and the root's announcer. */
export type UseAnnounceOutcomeProps = readonly [
  provider: DataViewsProvider<readonly SchemaFieldDefinition[]>,
  announce: ContextOptions["announce"],
];

/** Say an outcome, worded from the result count once the result lands. */
export type UseAnnounceOutcomeResult = (
  words: (count: Count) => string,
) => void;

/**
 * What the suggested values' facets are read for: the provider, then a field,
 * or null while none is.
 */
export type UseSuggestedFacetsProps = readonly [
  provider: DataViewsProvider<readonly SchemaFieldDefinition[]>,
  field: string | null,
];

/** The facets the values are suggested from; none while no field is. */
export type UseSuggestedFacetsResult = {
  /**
   * The facets of the result answering the applied filter and search, or
   * null while no result answers it: what counts and ranges are read from.
   */
  readonly answered: UseAnsweredFacetsResult;
  /**
   * The facets the latest result answered, whichever query it answered, or
   * null before any: what the server's options are listed from, so they stay
   * until a newer result lands.
   */
  readonly latest: Readonly<Record<string, Facet>> | null;
};

/** What the field's overflow reads: the bar's root. */
export type UseFieldOverflowProps = readonly [
  rootRef: RefObject<HTMLElement | null>,
];

/** Nothing: the hook only observes the bar's root. */
export type UseFieldOverflowResult = undefined;

/** What the focus handoff reads: the bar's root, and whether scripts run. */
export type UseLinkFocusHandoffProps = readonly [
  rootRef: RefObject<HTMLElement | null>,
  hydrated: boolean,
];

/** Nothing: the hook only moves focus as scripts take over. */
export type UseLinkFocusHandoffResult = undefined;

/** What the live count reads: the root's provider. */
export type UseAnswerCountProps = readonly [
  provider: DataViewsProvider<readonly SchemaFieldDefinition[]>,
];

/** The count answering the applied query; unknown while none does. */
export type UseAnswerCountResult = Count;

/**
 * What narrow mode follows: the bar's root, whose inline size is observed;
 * the entry, which takes focus that was in a hidden chip; and what is
 * called as the bar narrows, to move the stop off the hidden chips, and
 * as it widens again, the chips shown once more.
 */
export type UseNarrowModeProps = readonly [
  rootRef: RefObject<HTMLElement | null>,
  entryRef: RefObject<HTMLInputElement | null>,
  onNarrow: () => void,
  onWide: () => void,
];

/** Whether the bar is narrow. */
export type UseNarrowModeResult = boolean;

/** What the sheet's announcer redirects: the root's announcer. */
export type UseSheetAnnouncerProps = readonly [
  announce: ContextOptions["announce"],
];

/** The ref the sheet's status region takes, and the announcer over both. */
export type UseSheetAnnouncerResult = {
  readonly regionRef: RefObject<AnnouncerHandle | null>;
  readonly announce: ContextOptions["announce"];
};

/**
 * What the quick filters are drawn from: the element holding them, the
 * provider and words of the root, and the fields asked for, in order.
 */
export type UseQuickFiltersProps = readonly [
  part: RefObject<HTMLDivElement | null>,
  scope: MachineScope<readonly SchemaFieldDefinition[], RowRecord>,
  fields: QuickFiltersConfig["fields"],
];

/**
 * What the query bar is drawn from: its root, the provider and words of the
 * root around it, and the presets its fields offer.
 */
export type UseQueryBarProps = readonly [
  rootRef: RefObject<HTMLElement | null>,
  scope: MachineScope<readonly SchemaFieldDefinition[], RowRecord>,
  presets?: QueryBarConfig["presets"],
];

/** What the bar draws itself: everything but its chips' contents. */
export type QueryBarView = Omit<QueryBarState, "clauses" | "focus"> & {
  /** The clauses, in order, by the id each chip reads its own by. */
  readonly clauseIds: readonly string[];
};

/** The query bar's machine, and what the bar draws of it. */
export type UseQueryBarResult = {
  readonly machine: QueryBar;
  readonly view: QueryBarView;
};

/** The quick filters' machine, and each filter as it shows. */
export type UseQuickFiltersResult = {
  readonly machine: QuickFilters;
  readonly filters: readonly QuickFilter[];
  /** What attaches to the element around them, and tells their focus. */
  readonly attach: UseMergedRefResult<HTMLDivElement>;
};

/**
 * The quick filters' panels, as the bar holds them: a ref for each field's
 * filter button, and one call that closes every open panel, for a part
 * that takes the quick filters over.
 */
export type UseQuickFilterPanelsResult = {
  /** The ref one field's filter button hands its panel to; one per field. */
  readonly collectPanel: (
    field: string,
  ) => RefCallback<FilterButtonPanelHandle>;
  /** Close every quick filter's open panel. */
  readonly hidePanels: () => void;
};
