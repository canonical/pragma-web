import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { html, nothing, type TemplateResult } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { useMemo } from "storybook/preview-api";
import "../../lib/elements/DataViews/index.js";
import "../../lib/elements/DataViewsQueryBar/index.js";
import type { QueryBuilderConfig } from "./types.js";

/** One record the builder's clauses filter. */
type PoolMachine = {
  readonly id: string;
  readonly status: string;
  readonly pool: string;
  readonly owner: string;
};

/** Three closed fields, each with a handful of values. */
const collection = createCollection({
  identify: (machine: PoolMachine) => machine.id,
  fields: [
    {
      field: "status",
      kind: "choices",
      options: ["deployed", "ready", "commissioning", "broken"],
    },
    { field: "pool", kind: "choices", options: ["default", "gpu", "storage"] },
    { field: "owner", kind: "choices", options: ["admin", "alice", "bob"] },
  ],
});

/** Six machines across the values. */
const rows: readonly PoolMachine[] = [
  { id: "p1", status: "deployed", pool: "default", owner: "admin" },
  { id: "p2", status: "ready", pool: "gpu", owner: "alice" },
  { id: "p3", status: "commissioning", pool: "storage", owner: "bob" },
  { id: "p4", status: "broken", pool: "default", owner: "alice" },
  { id: "p5", status: "deployed", pool: "gpu", owner: "bob" },
  { id: "p6", status: "ready", pool: "storage", owner: "admin" },
];

/**
 * Draw the query bar over three closed fields, as the query input's stories
 * show the field hosted: the bar owns every rule of building, editing and
 * removing chips, and this host only gives it a collection. Story-only, and
 * called from a story's render, where Storybook's hooks run.
 *
 * @param config - The clauses the builder starts on, and the field's width.
 * @returns The root and its bar.
 */
export default function renderQueryBuilder({
  initial,
  inlineSize,
}: QueryBuilderConfig = {}): TemplateResult {
  // The configuration is read once, when the story mounts.
  const provider = useMemo(
    () =>
      createDataViewsProvider({
        collection,
        source: createArraySource({ rows, collection }),
        ...(initial === undefined ? {} : { initialState: { query: initial } }),
      }),
    [],
  );
  return html`<ds-data-views .provider=${provider}
    ><div style=${inlineSize === undefined ? nothing : styleMap({ inlineSize })}>
      <ds-data-views-query-bar label="Filter machines"></ds-data-views-query-bar>
    </div></ds-data-views
  >`;
}
