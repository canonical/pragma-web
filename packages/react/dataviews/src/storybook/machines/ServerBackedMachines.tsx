import type { NavigationAdapter, Source } from "@canonical/dataviews-core";
import type { ReactElement } from "react";
import { DataViews } from "../../lib/pattern/DataViews/index.js";
import type { StoryWords } from "../types.js";
import { SERVER_BACKED_FACETS, SERVER_BACKED_PARTS } from "./constants.js";
import { SERVER_BACKED_COLUMNS } from "./fixtures.js";
import { useMachineProvider } from "./hooks/index.js";
import type { Machine } from "./types.js";

/** How one server-backed screen is set up. Read once, when it mounts. */
type ServerBackedMachinesProps = StoryWords & {
  /** The source reaching the endpoint, built once for the screen. */
  readonly source: () => Source<Machine>;
  /** Where the applied query lives; in the provider alone by default. */
  readonly navigation?: NavigationAdapter | undefined;
};

/**
 * The screen the server-backed stories render: search, filters, the sortable
 * table and its pagination over one provider whose source reaches a mock
 * endpoint, asking it for the status and cores facets. The page holds five
 * machines, so paging reaches the endpoint too. Its root speaks `messages`
 * when given. Story-only.
 */
export default function ServerBackedMachines({
  source,
  navigation,
  ...words
}: ServerBackedMachinesProps): ReactElement {
  const provider = useMachineProvider({
    source,
    query: "page=1&size=5",
    navigation,
    facets: SERVER_BACKED_FACETS,
  });
  return (
    <DataViews provider={provider} {...words}>
      <DataViews.Search label={SERVER_BACKED_PARTS.searchLabel} />
      <DataViews.Filters labels={SERVER_BACKED_PARTS.labels} />
      <DataViews.DataTable
        columns={SERVER_BACKED_COLUMNS}
        label={SERVER_BACKED_PARTS.tableLabel}
        footer={<DataViews.Pagination sizes={SERVER_BACKED_PARTS.sizes} />}
      />
    </DataViews>
  );
}
