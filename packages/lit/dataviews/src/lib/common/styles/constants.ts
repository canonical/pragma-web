/**
 * The shared stylesheets, each imported once, as text, and compiled once: an
 * element lists the ones its shadow root draws with in its `static styles`,
 * and every instance of every element shares the compiled sheet. No rule is
 * written here.
 */

import importanceSheet from "@canonical/design-tokens/dist/modifiers.importance.css?inline";
import severitySheet from "@canonical/design-tokens/dist/modifiers.severity.css?inline";
import surfaceSheet from "@canonical/design-tokens/dist/modifiers.surface.css?inline";
import stateSheet from "@canonical/design-tokens/dist/states.css?inline";
import layersSheet from "@canonical/styles/layers.css?inline";
import densitySheet from "@canonical/styles/modifiers.density.css?inline";
import importanceShimSheet from "@canonical/styles/modifiers.importance.shim.css?inline";
import severityIconSheet from "@canonical/styles/modifiers.severity.icon.css?inline";
import stateShimSheet from "@canonical/styles/modifiers.states.shim.css?inline";
import normalizeSheet from "@canonical/styles/normalize.css?inline";
import resetSheet from "@canonical/styles/reset.css?inline";
import announcerSheet from "@canonical/styles-dataviews/common/Announcer/styles.css?inline";
import assistiveTextSheet from "@canonical/styles-dataviews/common/AssistiveText/styles.css?inline";
import menuSheet from "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Menu/styles.css?inline";
import menuItemSheet from "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/MenuItem/styles.css?inline";
import panelSheet from "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Panel/styles.css?inline";
import iconButtonSheet from "@canonical/styles-dataviews/common/IconButtonStandIn/styles.css?inline";
import boundFilterSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/BoundFilter/styles.css?inline";
import furtherConjunctSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/FurtherConjuncts/common/FurtherConjunct/styles.css?inline";
import linkRefusalsSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/LinkRefusals/styles.css?inline";
import presenceFilterSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/PresenceFilter/styles.css?inline";
import textFilterSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/TextFilter/styles.css?inline";
import dataViewsFiltersSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/styles.css?inline";
import dataViewsSearchSheet from "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSearch/styles.css?inline";
import dataTableSheet from "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css?inline";
import pageControlSheet from "@canonical/styles-dataviews/subcomponent/PaginationBar/common/PageControl/styles.css?inline";
import paginationBarSheet from "@canonical/styles-dataviews/subcomponent/PaginationBar/styles.css?inline";
import buttonSheet from "@canonical/styles-ds-global/component/Button/styles.css?inline";
import iconSheet from "@canonical/styles-ds-global/component/Icon/styles.css?inline";
import inputFrameSheet from "@canonical/styles-ds-global-form/frame.css?inline";
import checkboxInputSheet from "@canonical/styles-ds-global-form/subcomponent/CheckboxInput/styles.css?inline";
import selectInputSheet from "@canonical/styles-ds-global-form/subcomponent/SelectInput/styles.css?inline";
import { unsafeCSS } from "lit";

/** The order of the layers: first in every root, since layers belong to one tree. */
export const LAYERS = unsafeCSS(layersSheet);

/**
 * What every root that draws controls starts with, after the layers: the
 * page's element rules stop at a root, and the modifier classes are on inner
 * elements, where the page's own modifier rules do not reach.
 */
export const BASE = [
  normalizeSheet,
  resetSheet,
  surfaceSheet,
  severitySheet,
  importanceSheet,
  severityIconSheet,
  stateShimSheet,
  importanceShimSheet,
  stateSheet,
  densitySheet,
].map(unsafeCSS);

/** The design system's own parts, drawn as markup inside a root. */
export const BUTTON = unsafeCSS(buttonSheet);
export const ICON = unsafeCSS(iconSheet);
export const INPUT_FRAME = unsafeCSS(inputFrameSheet);
export const CHECKBOX_INPUT = unsafeCSS(checkboxInputSheet);
export const SELECT_INPUT = unsafeCSS(selectInputSheet);

/** The components' own sheets, and their private parts'. */
export const DATA_TABLE = unsafeCSS(dataTableSheet);
/** The filters form and its kinds, for each root that draws the form. */
export const FILTERS_FORM = [
  boundFilterSheet,
  furtherConjunctSheet,
  linkRefusalsSheet,
  presenceFilterSheet,
  textFilterSheet,
  dataViewsFiltersSheet,
].map(unsafeCSS);
export const DATA_VIEWS_SEARCH = unsafeCSS(dataViewsSearchSheet);
export const PAGE_CONTROL = unsafeCSS(pageControlSheet);
export const PAGINATION_BAR = unsafeCSS(paginationBarSheet);
export const ANNOUNCER = unsafeCSS(announcerSheet);
export const ASSISTIVE_TEXT = unsafeCSS(assistiveTextSheet);
export const MENU = unsafeCSS(menuSheet);
export const MENU_ITEM = unsafeCSS(menuItemSheet);
export const PANEL = unsafeCSS(panelSheet);
export const ICON_BUTTON = unsafeCSS(iconButtonSheet);
