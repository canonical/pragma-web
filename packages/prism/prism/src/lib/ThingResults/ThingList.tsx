import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import { Row } from "../Row/index.js";
import {
  type PrismSearchQuery,
  prismSearchQuery,
} from "../searchQuery/index.js";
import type { ThingListProps } from "./types.js";

const componentCssClassName = "prism-search-page";

/** The things matching a query, each drawn as a row in a list, under a count. */
export default function ThingList({
  variables,
  query,
  fetchPolicy,
  fetchKey,
}: ThingListProps): ReactElement {
  const { search } = useLazyLoadQuery<PrismSearchQuery>(
    prismSearchQuery,
    variables,
    { fetchPolicy, fetchKey },
  );
  const count = search.edges.length;

  return (
    <>
      <p className={`${componentCssClassName}-count`} role="status">
        {count === 1 ? "1 thing matches" : `${count} things match`} “{query}”
      </p>
      <ul className={`${componentCssClassName}-results`}>
        {search.edges.map(({ node }, index) => (
          <li
            className={`${componentCssClassName}-thing`}
            // A provider may list a thing twice; its place keeps keys unique.
            // biome-ignore lint/suspicious/noArrayIndexKey: the place is part of the key, beside the thing's IRI
            key={`${index}:${node.uri}`}
          >
            <Row node={node} />
          </li>
        ))}
      </ul>
    </>
  );
}
