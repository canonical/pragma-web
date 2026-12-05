import { useTranslation } from "@canonical/i18n-react";
import { Head } from "@canonical/react-head";
import { type ReactElement, Suspense } from "react";
import { useRelayEnvironment } from "react-relay";
import { createOperationDescriptor, getRequest } from "relay-runtime";
import { CodeMessage } from "#lib";
import ErrorBoundary from "./ErrorBoundary.js";
import ProductList, { PAGE_SIZE, productListQuery } from "./ProductList.js";

export default function CatalogPage(): ReactElement {
  const { t } = useTranslation();

  const environment = useRelayEnvironment();
  const canRenderQuery =
    typeof document !== "undefined" ||
    environment.check(
      createOperationDescriptor(getRequest(productListQuery), {
        count: PAGE_SIZE,
      }),
    ).status === "available";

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
        filled the store — after a failed or timed-out fetch, querying here
        would re-issue the same doomed request mid-stream. The loading
        fallback is rendered instead and the client fetches after hydration;
        markup matches, since a client without payloads paints the same
        fallback via Suspense first.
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
