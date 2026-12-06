import { useTranslation } from "@canonical/i18n-react";
import { Head } from "@canonical/react-head";
import { type ReactElement, Suspense, useSyncExternalStore } from "react";
import { useRelayEnvironment } from "react-relay";
import { CodeMessage } from "#lib";
import { hasServerAnswer } from "#relay";
import ErrorBoundary from "./ErrorBoundary.js";
import ProductList, { PAGE_SIZE, productListQuery } from "./ProductList.js";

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

export default function CatalogPage(): ReactElement {
  const { t } = useTranslation();

  const environment = useRelayEnvironment();
  const canRenderQuery =
    !useIsHydrating() ||
    hasServerAnswer(environment, productListQuery, { count: PAGE_SIZE });

  return (
    <section aria-labelledby="catalog-title">
      <Head title={t("catalog.title")} />
      <h1 id="catalog-title">{t("catalog.heading")}</h1>
      <CodeMessage message={t("catalog.intro")} />
      {/*
        SSR: the server waits for the route's `warm` (see `routes.ts`) and
        renders from the store it filled; the same records reach the browser
        with the page, so `useLazyLoadQuery` (store-or-network) renders
        synchronously on both sides and the client fetches nothing again.
      */}
      {/*
        The canonical Relay pairing: Suspense renders the pending state while
        `useLazyLoadQuery` is in flight, and the ErrorBoundary renders the
        failure state when the query errors (e.g. an unreachable endpoint in
        `VITE_GRAPHQL_URL` mode) — without it a thrown query error would
        unmount the whole tree to a blank page.
      */}
      {/*
        On the server, the query renders only when the route's warm already
        filled the store — after a failed, partial or timed-out answer,
        querying here would re-issue the same doomed request mid-stream. The
        loading text is rendered instead. The browser's hydration pass makes
        the same choice, rendering the query only when the server sent its
        answer, so the markup matches. Once hydrated, the browser renders the
        query, which fetches what the server did not send.
      */}
      {canRenderQuery ? (
        <ErrorBoundary fallback={<p role="alert">{t("catalog.error")}</p>}>
          <Suspense fallback={<p>{t("catalog.loading")}</p>}>
            <ProductList />
          </Suspense>
        </ErrorBoundary>
      ) : (
        <p>{t("catalog.loading")}</p>
      )}
    </section>
  );
}
