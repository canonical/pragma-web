import { Button } from "@canonical/react-ds-global";
import { type ReactElement, useMemo } from "react";
import { usePaginationFragment } from "react-relay";
import {
  type PrismEntityList_class$key,
  type PrismEntityListPaginationQuery,
  prismEntityListFragment,
} from "../graphql/index.js";
import { PAGE_SIZE } from "./constants.js";
import EntityCollection from "./EntityCollection.js";
import type { EntityRow } from "./types.js";

const componentCssClassName = "prism-entity-list";

/**
 * The class's things, a page of the graph at a time: the next page is
 * fetched when the reader asks for it, which needs scripts.
 */
export default function EntityPages({
  label,
  node,
}: {
  readonly label: string;
  readonly node: PrismEntityList_class$key;
}): ReactElement {
  const { data, hasNext, isLoadingNext, loadNext } = usePaginationFragment<
    PrismEntityListPaginationQuery,
    PrismEntityList_class$key
  >(prismEntityListFragment, node);
  const rows = useMemo(
    () =>
      data.instances.edges.map(
        ({ node: thing }): EntityRow => ({
          uri: thing.uri,
          label: thing._meta.slots.label.trim() || thing._meta.curie,
          category: thing._meta.slots.category,
          status: thing._meta.slots.status?.value ?? "",
          node: thing,
        }),
      ),
    [data],
  );

  if (rows.length === 0) {
    return (
      <p className={`${componentCssClassName}-empty`}>
        The graph has nothing of this kind yet.
      </p>
    );
  }

  return (
    <>
      <EntityCollection label={label} rows={rows} />
      {hasNext ? (
        <Button
          disabled={isLoadingNext}
          onClick={() => loadNext(PAGE_SIZE)}
          type="button"
        >
          {isLoadingNext ? "Loading more…" : "Load more"}
        </Button>
      ) : null}
    </>
  );
}
