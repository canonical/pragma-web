import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import { Row } from "../Row/index.js";
import {
  type PrismSearchQuery,
  prismSearchQuery,
} from "../searchQuery/index.js";
import type { ThingResultsProps } from "./types.js";

const componentCssClassName = "prism-search-page";

/**
 * The things matching a query, each drawn as a row in a list, under a
 * count. The search route's `warm` fetches the same answer, so the server
 * renders it.
 */
export default function ThingResults({
  variables,
  query,
}: ThingResultsProps): ReactElement {
  const { search } = useLazyLoadQuery<PrismSearchQuery>(
    prismSearchQuery,
    variables,
  );
  const count = search.edges.length;

  return (
    <>
      <p className={`${componentCssClassName}-count`} role="status">
        {count === 1 ? "1 thing matches" : `${count} things match`} “{query}”
      </p>
      <ul className={`${componentCssClassName}-results`}>
        {search.edges.map(({ node }) => (
          <li className={`${componentCssClassName}-thing`} key={node.uri}>
            <Row node={node} />
          </li>
        ))}
      </ul>
    </>
  );
}
