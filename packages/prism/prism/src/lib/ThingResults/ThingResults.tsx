import { type ReactElement, Suspense } from "react";
import { useRelayEnvironment } from "react-relay";
import { createOperationDescriptor, getRequest } from "relay-runtime";
import { SearchBoundary } from "../SearchBoundary/index.js";
import { prismSearchQuery } from "../searchQuery/index.js";
import ThingList from "./ThingList.js";
import type { ThingResultsProps } from "./types.js";

const componentCssClassName = "prism-search-page";

/**
 * The things the graph's search finds, on the search page.
 *
 * On the server, error boundaries do not run and a fetch during the render
 * would ask the graph a second time, in the middle of the stream: so the
 * list renders only from what the search route's `warm` put in the store,
 * and says the search is unavailable when the store does not have it. In
 * the browser, the list fetches what it lacks, says "Searching…" meanwhile,
 * and says the search is unavailable when it fails.
 */
export default function ThingResults({
  variables,
  query,
}: ThingResultsProps): ReactElement {
  const environment = useRelayEnvironment();
  const unavailable = (
    <p className={`${componentCssClassName}-count`} role="status">
      Search is unavailable.
    </p>
  );

  if (typeof document === "undefined") {
    const operation = createOperationDescriptor(
      getRequest(prismSearchQuery),
      variables,
    );

    return environment.check(operation).status === "available" ? (
      <ThingList fetchPolicy="store-only" query={query} variables={variables} />
    ) : (
      unavailable
    );
  }

  return (
    <SearchBoundary fallback={unavailable} text={variables.text}>
      {(attempt) => (
        <Suspense
          fallback={
            <p className={`${componentCssClassName}-count`}>Searching…</p>
          }
        >
          <ThingList fetchKey={attempt} query={query} variables={variables} />
        </Suspense>
      )}
    </SearchBoundary>
  );
}
