import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  DataViews,
  type DataViewsDataTableProps,
  useDataViewsValue,
} from "@canonical/dataviews-react";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { useIsHydrating } from "../Answer/index.js";
import EntityCards from "./EntityCards.js";
import EntityLabel from "./EntityLabel.js";
import entities from "./entities.js";
import type { EntityRow } from "./types.js";

const componentCssClassName = "prism-entity-list";

/** Where the reader's choice of table or cards is kept in the presentation. */
const LAYOUT_KEY = "prism.layout";

const columns: DataViewsDataTableProps["columns"] = [
  {
    id: "label",
    header: "Name",
    cell: EntityLabel,
    sortable: true,
    sizing: { kind: "flex", weight: 2, minPx: 160 },
  },
  {
    id: "category",
    header: "Kind",
    sortable: true,
    sizing: { kind: "flex", weight: 1, minPx: 120 },
  },
  {
    id: "status",
    header: "Status",
    sortable: true,
    sizing: { kind: "flex", weight: 1, minPx: 120 },
  },
];

/**
 * The things of a lens in DataViews: searched, sorted and paged in the page,
 * drawn as a table or as cards. Which of the two is the reader's preference,
 * kept in the provider's presentation, so it is a choice about the same list
 * and not another address; the switch appears once scripts run, and the
 * table is drawn until then.
 */
export default function EntityCollection({
  label,
  rows,
}: {
  readonly label: string;
  readonly rows: readonly EntityRow[];
}): ReactElement {
  const [{ provider, source }] = useState(() => {
    const source = createArraySource({
      rows,
      collection: entities,
      searchFields: ["label", "category"],
    });
    const provider = createDataViewsProvider({ collection: entities, source });

    // An array source answers within the call, so the first render, on the
    // server too, draws the rows.
    provider.refresh();

    return { provider, source };
  });
  const hydrating = useIsHydrating();
  const layout = useDataViewsValue(provider.presentation.state, {
    select: ({ presentation }) => presentation[LAYOUT_KEY],
  });
  const cards = !hydrating && layout === "cards";

  const given = useRef(rows);

  // More things arrive when the reader loads the next page from the graph.
  useEffect(() => {
    if (given.current !== rows) {
      given.current = rows;
      source.setRows(rows);
    }
  }, [source, rows]);

  return (
    <DataViews provider={provider}>
      <div className={`${componentCssClassName}-controls`}>
        <DataViews.Search />
        {hydrating ? null : (
          <fieldset className={`${componentCssClassName}-layout`}>
            <legend>Show as</legend>
            <button
              aria-pressed={!cards}
              onClick={() =>
                provider.presentation.arrange({ [LAYOUT_KEY]: "table" })
              }
              type="button"
            >
              Table
            </button>
            <button
              aria-pressed={cards}
              onClick={() =>
                provider.presentation.arrange({ [LAYOUT_KEY]: "cards" })
              }
              type="button"
            >
              Cards
            </button>
          </fieldset>
        )}
      </div>
      {cards ? (
        <EntityCards label={label} />
      ) : (
        <DataViews.DataTable columns={columns} label={label} />
      )}
      <DataViews.Pagination label={`${label} pages`} />
    </DataViews>
  );
}
