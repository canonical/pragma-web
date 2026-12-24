/**
 * The shared stylesheets, each imported once, as text, and compiled once: an
 * element lists the ones its shadow root draws with in its `static styles`,
 * and every instance of every element shares the compiled sheet. No rule is
 * written here.
 *
 * Each compile is marked pure: a bundler cannot tell that a call at the top
 * of a module does nothing else, and without the mark an application that
 * imports one element ships the sheets of all of them.
 */

import anticipationSheet from "@canonical/design-tokens/dist/modifiers.anticipation.css?inline";
import importanceSheet from "@canonical/design-tokens/dist/modifiers.importance.css?inline";
import severitySheet from "@canonical/design-tokens/dist/modifiers.severity.css?inline";
import surfaceSheet from "@canonical/design-tokens/dist/modifiers.surface.css?inline";
import stateSheet from "@canonical/design-tokens/dist/states.css?inline";
import elementsSheet from "@canonical/styles/elements.css?inline";
import layersSheet from "@canonical/styles/layers.css?inline";
import densitySheet from "@canonical/styles/modifiers.density.css?inline";
import importanceShimSheet from "@canonical/styles/modifiers.importance.shim.css?inline";
import severityIconSheet from "@canonical/styles/modifiers.severity.icon.css?inline";
import stateShimSheet from "@canonical/styles/modifiers.states.shim.css?inline";
import announcerSheet from "@canonical/styles-dataviews/common/Announcer/styles.css?inline";
import assistiveTextSheet from "@canonical/styles-dataviews/common/AssistiveText/styles.css?inline";
import conditionMarkSheet from "@canonical/styles-dataviews/common/ConditionMark/styles.css?inline";
import menuSheet from "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Menu/styles.css?inline";
import menuItemSheet from "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/MenuItem/styles.css?inline";
import panelSheet from "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Panel/styles.css?inline";
import iconButtonSheet from "@canonical/styles-dataviews/common/IconButtonStandIn/styles.css?inline";
import filterButtonSheet from "@canonical/styles-dataviews/component/FilterButton/styles.css?inline";
import filterOptionsGridSheet from "@canonical/styles-dataviews/component/FilterOptions/common/Grid/styles.css?inline";
import filterOptionsSheet from "@canonical/styles-dataviews/component/FilterOptions/styles.css?inline";
import queryChipEntrySheet from "@canonical/styles-dataviews/component/QueryChip/common/Entry/styles.css?inline";
import queryChipSegmentSheet from "@canonical/styles-dataviews/component/QueryChip/common/Segment/styles.css?inline";
import queryChipSheet from "@canonical/styles-dataviews/component/QueryChip/styles.css?inline";
import queryInputEntrySheet from "@canonical/styles-dataviews/component/QueryInput/common/Entry/styles.css?inline";
import queryInputSuggestionsSheet from "@canonical/styles-dataviews/component/QueryInput/common/Suggestions/styles.css?inline";
import queryInputSheet from "@canonical/styles-dataviews/component/QueryInput/styles.css?inline";
import queryChipsSheet from "@canonical/styles-dataviews/group/QueryChips/styles.css?inline";
import dataViewsActionBarSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsActionBar/styles.css?inline";
import boundFilterSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/BoundFilter/styles.css?inline";
import furtherConjunctSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/FurtherConjuncts/common/FurtherConjunct/styles.css?inline";
import linkRefusalsSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/LinkRefusals/styles.css?inline";
import presenceFilterSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/PresenceFilter/styles.css?inline";
import textFilterSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/TextFilter/styles.css?inline";
import dataViewsFiltersSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/styles.css?inline";
import filtersDisclosureSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/FiltersDisclosure/styles.css?inline";
import messageLineSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/MessageLine/styles.css?inline";
import boundsPanelSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/BoundsPanel/styles.css?inline";
import choicesPanelSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/ChoicesPanel/styles.css?inline";
import panelFormSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/PanelForm/styles.css?inline";
import presencePanelSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/PresencePanel/styles.css?inline";
import textPanelSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/TextPanel/styles.css?inline";
import typedInputSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/TypedInput/styles.css?inline";
import addFilterWalkSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/common/AddFilterWalk/styles.css?inline";
import stepListboxSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/common/StepListbox/styles.css?inline";
import querySheetSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/styles.css?inline";
import summaryButtonSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/SummaryButton/styles.css?inline";
import dataViewsQueryBarSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/styles.css?inline";
import savedViewsNameFormSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSavedViews/common/NameForm/styles.css?inline";
import dataViewsSavedViewsSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSavedViews/styles.css?inline";
import dataViewsSearchSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSearch/styles.css?inline";
import dataTableSheet from "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css?inline";
import dataTableSettingsMenuSheet from "@canonical/styles-dataviews/subcomponent/DataTableSettingsMenu/styles.css?inline";
import pageControlSheet from "@canonical/styles-dataviews/subcomponent/PaginationBar/common/PageControl/styles.css?inline";
import paginationBarSheet from "@canonical/styles-dataviews/subcomponent/PaginationBar/styles.css?inline";
import badgeSheet from "@canonical/styles-ds-global/component/Badge/styles.css?inline";
import buttonSheet from "@canonical/styles-ds-global/component/Button/styles.css?inline";
import iconSheet from "@canonical/styles-ds-global/component/Icon/styles.css?inline";
import tooltipSheet from "@canonical/styles-ds-global/component/Tooltip/styles.css?inline";
import spinnerSheet from "@canonical/styles-ds-global/subcomponent/Spinner/styles.css?inline";
import inputFrameSheet from "@canonical/styles-ds-global-form/frame.css?inline";
import checkboxInputSheet from "@canonical/styles-ds-global-form/subcomponent/CheckboxInput/styles.css?inline";
import dateInputSheet from "@canonical/styles-ds-global-form/subcomponent/DateInput/styles.css?inline";
import radioInputSheet from "@canonical/styles-ds-global-form/subcomponent/RadioInput/styles.css?inline";
import selectInputSheet from "@canonical/styles-ds-global-form/subcomponent/SelectInput/styles.css?inline";
import textInputSheet from "@canonical/styles-ds-global-form/subcomponent/TextInput/styles.css?inline";
import { unsafeCSS } from "lit";

/** The order of the layers: first in every root, since layers belong to one tree. */
export const LAYERS = /* @__PURE__ */ unsafeCSS(layersSheet);

/**
 * What every root that draws controls starts with, after the layers: the
 * page's element rules stop at a root, and the modifier classes are on inner
 * elements, where the page's own modifier rules do not reach. The element
 * rules are the design system's own entry for them: its reset, and the type
 * of its paragraphs and headings.
 */
export const BASE = /* @__PURE__ */ [
  elementsSheet,
  surfaceSheet,
  // Before the shims below, as the design system orders them: on a
  // destructive control the shims then read the anticipation's colours.
  anticipationSheet,
  severitySheet,
  importanceSheet,
  severityIconSheet,
  stateShimSheet,
  importanceShimSheet,
  stateSheet,
  densitySheet,
].map(unsafeCSS);

/** The design system's own parts, drawn as markup inside a root. */
export const BADGE = /* @__PURE__ */ unsafeCSS(badgeSheet);
export const BUTTON = /* @__PURE__ */ unsafeCSS(buttonSheet);
export const ICON = /* @__PURE__ */ unsafeCSS(iconSheet);
export const INPUT_FRAME = /* @__PURE__ */ unsafeCSS(inputFrameSheet);
export const CHECKBOX_INPUT = /* @__PURE__ */ unsafeCSS(checkboxInputSheet);
export const DATE_INPUT = /* @__PURE__ */ unsafeCSS(dateInputSheet);
export const RADIO_INPUT = /* @__PURE__ */ unsafeCSS(radioInputSheet);
export const SELECT_INPUT = /* @__PURE__ */ unsafeCSS(selectInputSheet);
export const SPINNER = /* @__PURE__ */ unsafeCSS(spinnerSheet);
export const TEXT_INPUT = /* @__PURE__ */ unsafeCSS(textInputSheet);
export const TOOLTIP = /* @__PURE__ */ unsafeCSS(tooltipSheet);

/** The components' own sheets, and their private parts'. */
export const DATA_TABLE = /* @__PURE__ */ unsafeCSS(dataTableSheet);
export const DATA_VIEWS_ACTION_BAR = /* @__PURE__ */ unsafeCSS(
  dataViewsActionBarSheet,
);
export const DATA_TABLE_SETTINGS_MENU = /* @__PURE__ */ unsafeCSS(
  dataTableSettingsMenuSheet,
);
/** The filters form and its kinds, for each root that draws the form. */
export const FILTERS_FORM = /* @__PURE__ */ [
  boundFilterSheet,
  furtherConjunctSheet,
  linkRefusalsSheet,
  presenceFilterSheet,
  textFilterSheet,
  dataViewsFiltersSheet,
].map(unsafeCSS);
/** The query bar's own parts: its lines, its quick filters and its sheet. */
export const QUERY_BAR = /* @__PURE__ */ [
  filtersDisclosureSheet,
  messageLineSheet,
  boundsPanelSheet,
  choicesPanelSheet,
  panelFormSheet,
  presencePanelSheet,
  textPanelSheet,
  typedInputSheet,
  addFilterWalkSheet,
  stepListboxSheet,
  querySheetSheet,
  summaryButtonSheet,
  dataViewsQueryBarSheet,
].map(unsafeCSS);
/** The blocks a query is drawn with, each alone and in the order they nest. */
export const FILTER_BUTTON = /* @__PURE__ */ unsafeCSS(filterButtonSheet);
export const FILTER_OPTIONS = /* @__PURE__ */ [
  filterOptionsGridSheet,
  filterOptionsSheet,
].map(unsafeCSS);
export const QUERY_CHIP = /* @__PURE__ */ [
  queryChipEntrySheet,
  queryChipSegmentSheet,
  queryChipSheet,
].map(unsafeCSS);
export const QUERY_CHIPS = /* @__PURE__ */ unsafeCSS(queryChipsSheet);
export const QUERY_INPUT = /* @__PURE__ */ [
  queryInputEntrySheet,
  queryInputSuggestionsSheet,
  queryInputSheet,
].map(unsafeCSS);
export const CONDITION_MARK = /* @__PURE__ */ unsafeCSS(conditionMarkSheet);
/** The saved views' own sheet, and its name dialog's. */
export const DATA_VIEWS_SAVED_VIEWS = /* @__PURE__ */ [
  savedViewsNameFormSheet,
  dataViewsSavedViewsSheet,
].map(unsafeCSS);
export const DATA_VIEWS_SEARCH =
  /* @__PURE__ */ unsafeCSS(dataViewsSearchSheet);
export const PAGE_CONTROL = /* @__PURE__ */ unsafeCSS(pageControlSheet);
export const PAGINATION_BAR = /* @__PURE__ */ unsafeCSS(paginationBarSheet);
export const ANNOUNCER = /* @__PURE__ */ unsafeCSS(announcerSheet);
export const ASSISTIVE_TEXT = /* @__PURE__ */ unsafeCSS(assistiveTextSheet);
export const MENU = /* @__PURE__ */ unsafeCSS(menuSheet);
export const MENU_ITEM = /* @__PURE__ */ unsafeCSS(menuItemSheet);
export const PANEL = /* @__PURE__ */ unsafeCSS(panelSheet);
export const ICON_BUTTON = /* @__PURE__ */ unsafeCSS(iconButtonSheet);
