import {
  createArraySource,
  createDataViewsProvider,
  createMemoryLocation,
} from "@canonical/dataviews-core";
import {
  DataViews,
  type DataViewsDataTableProps,
  useDataViewsValue,
} from "@canonical/dataviews-react";
import { type ReactElement, useState } from "react";
import { useIsHydrating } from "../../../../../hydration/index.js";
import entities from "../../../../entities.js";
import { EntityCards, EntityLabel } from "./common/index.js";
import type { EntityCollectionProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-collection";

/** Where the reader's choice of table or cards is kept in the presentation. */
const LAYOUT_KEY = "prism.layout";

const columns: DataViewsDataTableProps["columns"] = [
  {
    id: "label",
    header: "Name",
    cell: EntityLabel,
    sizing: { kind: "flex", weight: 2, minPx: 160 },
  },
  {
    id: "category",
    header: "Kind",
    sizing: { kind: "flex", weight: 1, minPx: 120 },
  },
  {
    id: "status",
    header: "Status",
    sizing: { kind: "flex", weight: 1, minPx: 120 },
  },
];

/**
 * One page of the list's things in DataViews, as a table or as cards. It
 * holds only the page the graph answered, so it offers no search, sort or
 * paging of its own, which would cover that page alone: the list's links
 * page through the class. Table or cards is the reader's preference, kept in
 * the provider's presentation; the switch appears once scripts run, and the
 * table is drawn until then.
 */
export default function EntityCollection({
  label,
  rows,
  className,
  ...props
}: EntityCollectionProps): ReactElement {
  const [provider] = useState(() => {
    const source = createArraySource({ rows, collection: entities });
    const provider = createDataViewsProvider({
      collection: entities,
      source,
      // A window as large as the page, so every row of it is drawn.
      location: createMemoryLocation({ href: `/?size=${rows.length}` }),
    });

    // An array source answers within the call, so the first render, on the
    // server too, draws the rows.
    provider.refresh();

    return provider;
  });
  const hydrating = useIsHydrating();
  const layout = useDataViewsValue(provider.presentation.state, {
    select: ({ presentation }) => presentation[LAYOUT_KEY],
  });
  const cards = !hydrating && layout === "cards";

  return (
    <div
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <DataViews provider={provider}>
        {hydrating ? null : (
          <fieldset className="layout">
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
        {cards ? (
          <EntityCards label={label} />
        ) : (
          <DataViews.DataTable columns={columns} label={label} />
        )}
      </DataViews>
    </div>
  );
}
