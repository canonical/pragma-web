import { type ReactElement, Suspense, useSyncExternalStore } from "react";
import { useRelayEnvironment } from "react-relay";
import { createOperationDescriptor, getRequest } from "relay-runtime";
import { SearchBoundary } from "../SearchBoundary/index.js";
import { prismSearchQuery } from "../searchQuery/index.js";
import ThingList from "./ThingList.js";
import type { ThingResultsProps } from "./types.js";

const componentCssClassName = "prism-search-page";

const subscribeToNothing = () => () => {};

/**
 * `true` on the server and during the browser's hydration pass, `false`
 * once the page has hydrated; React renders again when it flips.
 */
function useIsHydrating(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => false,
    () => true,
  );
}

/**
 * The things the graph's search finds, on the search page.
 *
 * On the server, error boundaries do not run and a fetch during the render
 * would ask the graph a second time, in the middle of the stream: so the
 * list renders only from what the search route's `warm` put in the store,
 * read without fetching, and the page says the search is unavailable when
 * the store does not have it. The browser's hydration pass makes the same
 * choice from the records the server sent, so the markup matches; once
 * hydrated, the list fetches what the server did not have, says
 * "Searching…" meanwhile, and says the search is unavailable when it fails.
 * Both sides render the same boundary and suspense around it.
 */
export default function ThingResults({
  variables,
  query,
}: ThingResultsProps): ReactElement {
  const environment = useRelayEnvironment();
  const hydrating = useIsHydrating();
  const answered =
    environment.check(
      createOperationDescriptor(getRequest(prismSearchQuery), variables),
    ).status === "available";
  const unavailable = (
    <p className={`${componentCssClassName}-count`} role="status">
      Search is unavailable.
    </p>
  );

  return (
    <SearchBoundary fallback={unavailable} text={variables.text}>
      {(attempt) => (
        <Suspense
          fallback={
            <p className={`${componentCssClassName}-count`}>Searching…</p>
          }
        >
          {!hydrating ? (
            <ThingList fetchKey={attempt} query={query} variables={variables} />
          ) : answered ? (
            <ThingList
              fetchPolicy="store-only"
              query={query}
              variables={variables}
            />
          ) : (
            unavailable
          )}
        </Suspense>
      )}
    </SearchBoundary>
  );
}
