import {
  type AnyDataViewsProvider,
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
  createWindowNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  barMachineCollection,
  barMachines,
  pooledMachineCollection,
  pooledMachines,
} from "@canonical/dataviews-core/testing";
import { html, nothing, type TemplateResult } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { useMemo } from "storybook/preview-api";
import { createColumns } from "../../index.js";
import "../../lib/elements/DataViews/index.js";
import "../../lib/elements/DataViewsActionBar/index.js";
import "../../lib/elements/DataViewsQueryBar/index.js";
import "../../lib/elements/DataViewsTable/index.js";
import { BAR_COLUMN_DECLARATIONS } from "./constants.js";
import startFrameAt from "./startFrameAt.js";
import type { BarConfig, BarStoryArgs } from "./types.js";

/** The bar machines' columns. */
const BAR_COLUMNS = createColumns({
  collection: barMachineCollection,
  columns: BAR_COLUMN_DECLARATIONS,
});

/** The same columns over the pooled machines, as their table checks. */
const POOLED_COLUMNS = createColumns({
  collection: pooledMachineCollection,
  columns: BAR_COLUMN_DECLARATIONS,
});

/** A press that takes no focus, as a toolbar's control takes none. */
const keepFocus = (event: Event): void => {
  event.preventDefault();
};

/** Where one story's query lives: the frame's address, in memory, or nowhere. */
const readNavigation = ({
  withHistory = false,
  params,
}: BarConfig): { readonly navigation?: NavigationAdapter } => {
  if (params !== undefined) {
    return { navigation: createMemoryNavigation({ params }) };
  }
  return withHistory ? { navigation: createWindowNavigation() } : {};
};

/** One story's provider over the machines, as its configuration asks. */
const createProvider = (config: BarConfig): AnyDataViewsProvider => {
  const { query, withHistory = false, withPools = false, selected } = config;
  if (withHistory) startFrameAt(query ?? "");
  const rest = {
    ...readNavigation(config),
    ...(query === undefined ? {} : { initialState: { query } }),
  };
  const provider = withPools
    ? createDataViewsProvider({
        collection: pooledMachineCollection,
        source: createArraySource({
          rows: pooledMachines,
          collection: pooledMachineCollection,
          searchFields: ["hostname"],
        }),
        facets: ["status", "tags", "pool"],
        ...rest,
      })
    : createDataViewsProvider({
        collection: barMachineCollection,
        source: createArraySource({
          rows: barMachines,
          collection: barMachineCollection,
          searchFields: ["hostname"],
        }),
        facets: ["status", "tags"],
        ...rest,
      });
  if (selected !== undefined) provider.store.selection.add(selected);
  return provider;
};

/**
 * Draw the query bar over the sixty machines, with their table, as a story
 * configures them. Story-only, and called from a story's render, where
 * Storybook's hooks run.
 *
 * @param args - The bar's properties, and the words its root speaks.
 * @param config - How the story's machines start.
 * @returns The root, its bar and its table, under an action bar where the
 * story selects rows.
 */
export default function renderBarMachines(
  args: BarStoryArgs,
  config: BarConfig = {},
): TemplateResult {
  // The configuration is read once, when the story mounts.
  const provider = useMemo(() => createProvider(config), []);
  const { inlineSize, withOutsideChange = false, withPools = false } = config;
  return html`<ds-data-views .provider=${provider} .messages=${args.messages}
    >${
      config.selected === undefined
        ? nothing
        : html`<ds-data-views-action-bar
            ><button type="button" slot="actions">Tag</button
            ></ds-data-views-action-bar
          >`
    }${
      withOutsideChange
        ? html`<button
            type="button"
            @pointerdown=${keepFocus}
            @mousedown=${keepFocus}
            @click=${() =>
              provider.store.query.setPredicate({
                field: "tags",
                operator: "isAny",
                operands: ["ex-ssd"],
              })}
          >
            Show only machines tagged ex-ssd
          </button>`
        : nothing
    }
    <div style=${inlineSize === undefined ? nothing : styleMap({ inlineSize })}>
      <ds-data-views-query-bar
        label=${args.label ?? nothing}
        .quickFilters=${args.quickFilters}
        .presets=${args.presets}
      ></ds-data-views-query-bar>
    </div>
    <ds-data-views-table
      label="Machines"
      ?selectable=${config.selected !== undefined}
      .columns=${withPools ? POOLED_COLUMNS : BAR_COLUMNS}
    ></ds-data-views-table
  ></ds-data-views>`;
}
