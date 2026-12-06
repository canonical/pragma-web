import {
  createMemoryAdapter,
  createRouter,
  type RouterDehydratedState,
  resolveRoute,
  route,
  warmRoute,
} from "@canonical/router-core";
import { Outlet, RouterProvider } from "@canonical/router-react";
import { act } from "@testing-library/react";
import { type ReactElement, Suspense, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { RelayEnvironmentProvider } from "react-relay";
import type { Environment } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { vi } from "vitest";
import { definitionsLens } from "../lib/Definitions/index.js";
import { articleView, entityLens, factsView } from "../lib/EntityLens/index.js";
import { createTestEnvironment } from "./graph/index.js";

function Summary({ uri }: { readonly uri: string }): ReactElement {
  return <p>{`Summary of ${uri}`}</p>;
}

/** A test site with an entity lens of each shape and the Definitions lens. */
export const lensRoutes = {
  ...entityLens({
    name: "notes",
    url: "/notes",
    class: "ex:Note",
    lens: { label: "Notes", order: 1 },
    views: {
      facts: factsView,
      article: articleView,
      parts: {
        label: "Parts",
        sections: [
          { id: "summary", heading: "Summary", content: Summary },
          {
            id: "facts",
            heading: "Facts",
            content: factsView.content,
            warm: factsView.warm,
          },
        ],
      },
    },
  }),
  ...entityLens({
    name: "components",
    url: "/components",
    class: "https://ds.canonical.com/Component",
    lens: { label: "Components", order: 2 },
  }),
  ...entityLens({
    name: "stages",
    url: "/stages",
    class: "ds:DocumentationStage",
    lens: { label: "Stages", order: 3 },
  }),
  ...entityLens({
    name: "missing",
    url: "/missing",
    class: "ex:Missing",
    lens: { label: "Missing", order: 4 },
  }),
  ...definitionsLens({
    name: "definitions",
    url: "/definitions",
    lens: { label: "Definitions", order: 5 },
  }),
} as const;

export const lensNotFound = route({
  url: "/not-found",
  content: () => <h1>Not found</h1>,
});

type LensRouter = ReturnType<
  typeof createRouter<typeof lensRoutes, typeof lensNotFound>
>;

/** The providers and the outlet a lens page renders in. */
export function LensShell({
  router,
  environment,
}: {
  readonly router: LensRouter;
  readonly environment: Environment;
}): ReactElement {
  return (
    <RelayEnvironmentProvider environment={environment}>
      <RouterProvider router={router}>
        <Suspense fallback={<p>Loading</p>}>
          <Outlet fallback={<p>Loading</p>} />
        </Suspense>
      </RouterProvider>
    </RelayEnvironmentProvider>
  );
}

/**
 * Serve a page as the engine's server step does: warm the matched routes,
 * then render from what that put in the store.
 */
export async function serveLens(
  url: string,
  { hold }: { readonly hold?: () => Promise<void> } = {},
) {
  const environment = createTestEnvironment({ hold });
  const context = { environment };
  const router = createRouter(lensRoutes, { notFound: lensNotFound, context });
  const answer = await warmRoute(resolveRoute(router, url), {
    signal: new AbortController().signal,
    context,
    onError: () => {},
  });
  if (answer.kind === "redirect" || !answer.state) {
    throw new Error(`${url} answered no page.`);
  }

  // As the page's data carries it to the browser: plain, by its fields.
  const { href, kind, routeId, status } = answer.state;
  const state: RouterDehydratedState = { href, kind, routeId, status };

  router.hydrate(answer.state);

  return {
    html: renderToString(
      <LensShell environment={environment} router={router} />,
    ),
    records: environment.getStore().getSource().toJSON() as RecordMap,
    state,
    status: answer.status,
  };
}

const roots: Root[] = [];
const containers: HTMLElement[] = [];

/** Unmount every page `hydrateLens` hydrated. */
export async function cleanUpLenses(): Promise<void> {
  for (const root of roots.splice(0)) {
    await act(async () => root.unmount());
  }
  for (const container of containers.splice(0)) container.remove();
}

/**
 * Serve a page, then hydrate its HTML in the browser from the records the
 * server sent, recording every fetch and every error React recovers from.
 */
export async function serveThenHydrateLens(
  url: string,
  {
    serverHold,
    browserHold = () => Promise.resolve(),
  }: {
    readonly serverHold?: () => Promise<void>;
    readonly browserHold?: () => Promise<void>;
  } = {},
) {
  const { html, records, state } = await serveLens(url, { hold: serverHold });
  const browserFetches = vi.fn(browserHold);
  const environment = createTestEnvironment({ hold: browserFetches, records });
  const router = createRouter(lensRoutes, {
    adapter: createMemoryAdapter(url),
    notFound: lensNotFound,
    context: { environment },
    hydratedState: state,
  });
  const onRecoverableError = vi.fn();
  const container = document.createElement("div");

  container.innerHTML = html;
  document.body.append(container);
  containers.push(container);
  await act(async () => {
    roots.push(
      hydrateRoot(
        container,
        <LensShell environment={environment} router={router} />,
        { onRecoverableError },
      ),
    );
  });

  return { html, records, browserFetches, onRecoverableError, router };
}

/**
 * A page of the lens test site at `url`, as a browser draws it after
 * navigating there: the routes' `warm` and the page's queries fetch from the
 * test graph. For stories.
 */
export function LensSite({ url }: { readonly url: string }): ReactElement {
  const [{ environment, router }] = useState(() => {
    const environment = createTestEnvironment();

    return {
      environment,
      router: createRouter(lensRoutes, {
        adapter: createMemoryAdapter(url),
        notFound: lensNotFound,
        context: { environment },
      }),
    };
  });

  return <LensShell environment={environment} router={router} />;
}
