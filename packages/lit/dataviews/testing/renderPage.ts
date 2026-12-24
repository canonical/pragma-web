import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Scenario } from "@canonical/dataviews-core/testing";
import { html, nothing, type TemplateResult } from "lit";
import "../src/lib/elements/DataTableSettingsMenu/index.js";
import "../src/lib/elements/DataViews/index.js";
import "../src/lib/elements/DataViewsActionBar/index.js";
import "../src/lib/elements/DataViewsFilters/index.js";
import "../src/lib/elements/DataViewsPagination/index.js";
import "../src/lib/elements/DataViewsQueryBar/index.js";
import "../src/lib/elements/DataViewsSavedViews/index.js";
import "../src/lib/elements/DataViewsSearch/index.js";
import "../src/lib/elements/DataViewsSortPanel/index.js";
import "../src/lib/elements/DataViewsTable/index.js";
import {
  createColumns,
  type DataViewsQueryBarProps as QueryBarProps,
} from "../src/index.js";
import {
  type DataTableVirtualization,
  virtualizeRows,
} from "../src/lib/virtualization/index.js";

/** The page a scenario asks for. */
export type PageSetup = Parameters<Parameters<Scenario["run"]>[0]>[0];

type Part = PageSetup["parts"][number];
type Declare = typeof createColumns<
  readonly SchemaFieldDefinition[],
  RowRecord
>;
type Columns = Parameters<Declare>[0];

/** The tag that draws each part a scenario names. */
const TAGS: Readonly<Record<string, string>> = {
  ActionBar: "ds-data-views-action-bar",
  Filters: "ds-data-views-filters",
  Pagination: "ds-data-views-pagination",
  QueryBar: "ds-data-views-query-bar",
  SavedViews: "ds-data-views-saved-views",
  Search: "ds-data-views-search",
  SortPanel: "ds-data-views-sort-panel",
  Table: "ds-data-views-table",
};

/** The name of the error a page throws for an element no entry registers. */
export const NOT_DRAWN = "NotDrawnError";

/**
 * @throws A marked error, for a tag whose element is not drawn yet: its entry
 * registers nothing, so a page that asks for it cannot be mounted.
 */
const assertDrawn = (tag: string): void => {
  if (customElements.get(tag) === undefined) {
    const error = new Error(`<${tag}> is not drawn yet`);
    error.name = NOT_DRAWN;
    throw error;
  }
};

/** One list for each table: a table takes no list but `createColumns`'. */
const declared = new WeakMap<object, ReturnType<Declare>>();

const declareColumns = (
  columns: Columns["columns"],
  collection: Columns["collection"],
): ReturnType<Declare> => {
  const held = declared.get(columns);
  if (held !== undefined) {
    return held;
  }
  const made = createColumns({ collection, columns });
  declared.set(columns, made);
  return made;
};

/**
 * One descriptor for each table that asks for one, made where the page is
 * drawn: a server's half of the page holds a copy of the package of its own.
 */
const virtualized = new WeakMap<object, DataTableVirtualization>();

const readVirtualization = (
  part: Part,
  estimatedRowHeight: number | undefined,
): DataTableVirtualization | undefined => {
  if (estimatedRowHeight === undefined) {
    return undefined;
  }
  const held = virtualized.get(part) ?? virtualizeRows({ estimatedRowHeight });
  virtualized.set(part, held);
  return held;
};

const renderPart = (
  part: Part,
  root: PageSetup["provider"],
): TemplateResult => {
  const tag = TAGS[String(part.part)];
  if (tag === undefined) {
    throw new Error(`no part ${String(part.part)} in Lit`);
  }
  assertDrawn(tag);
  switch (part.part) {
    case "Table": {
      // The one place where a scenario's data becomes a table's properties.
      // No scenario asks for `estimatedRowHeight`: the package's own tests do,
      // of a table that mounts only the rows near its viewport.
      const {
        columns,
        estimatedRowHeight,
        id,
        label,
        provider,
        selectable,
        settings,
      } = part as {
        readonly columns?: Columns["columns"];
        readonly estimatedRowHeight?: number;
        readonly id?: string;
        readonly label?: string;
        readonly provider?: PageSetup["provider"];
        readonly selectable?: boolean;
        readonly settings?: boolean;
      };
      return html`<ds-data-views-table
        id=${id ?? nothing}
        label=${label ?? nothing}
        ?selectable=${selectable === true}
        ?settings=${settings === true}
        .provider=${provider}
        .virtualization=${readVirtualization(part, estimatedRowHeight)}
        .columns=${
          columns === undefined
            ? undefined
            : declareColumns(columns, (provider ?? root).collection)
        }
      ></ds-data-views-table>`;
    }
    case "ActionBar": {
      // What the page gives the bar stands in its slots.
      const { actions = [], indicator } = part as {
        readonly actions?: readonly string[];
        readonly indicator?: string;
      };
      return html`<ds-data-views-action-bar
        >${
          indicator === undefined
            ? nothing
            : html`<span slot="indicator" role="status">${indicator}</span>`
        }${actions.map(
          (name) => html`<button type="button" slot="actions">${name}</button>`,
        )}</ds-data-views-action-bar
      >`;
    }
    case "Filters": {
      const { label, primary } = part as {
        readonly label?: string;
        readonly primary?: readonly string[];
      };
      return html`<ds-data-views-filters
        label=${label ?? nothing}
        .primary=${primary}
      ></ds-data-views-filters>`;
    }
    case "Pagination":
      return html`<ds-data-views-pagination></ds-data-views-pagination>`;
    case "QueryBar": {
      const { label, quickFilters, presets } = part as {
        readonly label?: string;
        readonly quickFilters?: QueryBarProps["quickFilters"];
        readonly presets?: QueryBarProps["presets"];
      };
      return html`<ds-data-views-query-bar
        label=${label ?? nothing}
        .quickFilters=${quickFilters}
        .presets=${presets}
      ></ds-data-views-query-bar>`;
    }
    case "SavedViews": {
      const { label } = part as { readonly label?: string };
      return html`<ds-data-views-saved-views
        label=${label ?? nothing}
      ></ds-data-views-saved-views>`;
    }
    case "Search": {
      const { label } = part as { readonly label?: string };
      return html`<ds-data-views-search
        label=${label ?? nothing}
      ></ds-data-views-search>`;
    }
    case "SortPanel": {
      const { label } = part as { readonly label?: string };
      return html`<ds-data-views-sort-panel
        label=${label ?? nothing}
      ></ds-data-views-sort-panel>`;
    }
    default:
      // Its tag is known and nothing registers it: `assertDrawn` threw.
      throw new Error(`no part ${String(part.part)} is drawn in Lit`);
  }
};

/**
 * Draw the page a scenario asks for, as a server and a browser both draw it:
 * one root over the scenario's provider, and its parts in order.
 *
 * @param setup - The provider, the parts and the messages.
 * @returns The page.
 * @throws An error named `NOT_DRAWN` where the page asks for an element that
 * is not drawn yet.
 */
export default function renderPage({
  provider,
  parts,
  messages,
}: PageSetup): TemplateResult {
  return html`<ds-data-views .provider=${provider} .messages=${messages}
    >${parts.map((part) => renderPart(part, provider))}</ds-data-views
  >`;
}
