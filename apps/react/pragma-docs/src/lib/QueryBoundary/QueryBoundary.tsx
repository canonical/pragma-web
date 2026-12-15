import {
  type ReactElement,
  Suspense,
  useMemo,
  useSyncExternalStore,
} from "react";
import { useRelayEnvironment } from "react-relay";
import ErrorBoundary from "#lib/ErrorBoundary";
import { hasServerAnswer } from "#relay";
import type { QueryBoundaryProps } from "./types.js";

const subscribeToNothing = () => () => {};

/**
 * `true` on the server and during the browser's hydration pass, `false`
 * once the page has hydrated (React re-renders when it flips).
 */
function useIsHydrating(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => false,
    () => true,
  );
}

/**
 * The boundary around a page's query. On the server the query renders only
 * when the route's `warm` filled the store: after a failed, partial or late
 * answer, querying would fetch again in the middle of the stream, so the
 * loading state renders instead. The browser's hydration pass makes the same
 * choice, rendering the query only when the server sent its answer, so the
 * markup matches; once hydrated, it renders the query, which fetches what the
 * server did not send.
 */
export default function QueryBoundary({
  query,
  variables,
  loading,
  error,
  children,
}: QueryBoundaryProps): ReactElement {
  const environment = useRelayEnvironment();
  const canRenderQuery =
    !useIsHydrating() || hasServerAnswer(environment, query, variables);
  const resetKey = JSON.stringify(variables);

  // The same element while the choice holds: when hydration ends, React
  // renders this boundary again, and new props on a Suspense boundary that
  // has not finished hydrating make React discard its server HTML and render
  // it anew from the loading state.
  return useMemo(() => {
    if (!canRenderQuery) return <>{loading}</>;

    return (
      <ErrorBoundary fallback={error} resetKey={resetKey}>
        <Suspense fallback={loading}>{children}</Suspense>
      </ErrorBoundary>
    );
  }, [canRenderQuery, children, error, loading, resetKey]);
}
