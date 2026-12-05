import { route } from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import type { ReactElement } from "react";
import { RelayEnvironmentProvider } from "react-relay";
import {
  type ConcreteRequest,
  Environment,
  type GraphQLResponse,
  Network,
  Observable,
  RecordSource,
  Store,
} from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import {
  notFoundRoute,
  SiteOutlet,
  siteRoutes,
} from "../../testing/siteRoutes.js";
import { warmQuery } from "../warmQuery/index.js";
import renderPage from "./renderPage.js";
import type { ShellProps } from "./types.js";

const selections = [
  {
    alias: null,
    args: null,
    kind: "ScalarField",
    name: "greeting",
    storageKey: null,
  },
] as const;

const query = {
  fragment: {
    argumentDefinitions: [],
    kind: "Fragment",
    metadata: null,
    name: "GreetingQuery",
    selections,
    type: "Query",
    abstractKey: null,
  },
  kind: "Request",
  operation: {
    argumentDefinitions: [],
    kind: "Operation",
    name: "GreetingQuery",
    selections,
  },
  params: {
    cacheID: "greeting",
    id: null,
    metadata: {},
    name: "GreetingQuery",
    operationKind: "query",
    text: "query GreetingQuery { greeting }",
  },
} as unknown as ConcreteRequest;

const routes = {
  ...siteRoutes,
  greeting: route({
    url: "/greeting",
    content: () => <h1>Greeting</h1>,
    warm: (_params, _search, { context, signal }) =>
      warmQuery(
        (context as { environment: Environment }).environment,
        query,
        {},
        {
          signal,
        },
      ),
  }),
  failing: route({
    url: "/failing",
    content: () => <h1>Failing</h1>,
    warm: () => Promise.reject(new Error("graph down")),
  }),
} as const;

const html =
  '<!doctype html><html><head><script type="module" src="/entry.js"></script></head><body><div id="root"></div></body></html>';

function Shell({
  router,
  environment,
}: ShellProps<typeof routes, typeof notFoundRoute>): ReactElement {
  return (
    <RelayEnvironmentProvider environment={environment}>
      <RouterProvider router={router}>
        <SiteOutlet />
      </RouterProvider>
    </RelayEnvironmentProvider>
  );
}

function createEnvironment() {
  const fetch = vi.fn(() =>
    Observable.create<GraphQLResponse>((sink) => {
      sink.next({ data: { greeting: "hello" } });
      sink.complete();
    }),
  );

  return {
    environment: new Environment({
      network: Network.create(fetch),
      store: new Store(new RecordSource()),
    }),
    fetch,
  };
}

async function render(path: string, headers: Record<string, string> = {}) {
  const { environment, fetch } = createEnvironment();
  const response = await renderPage(
    new Request(`http://localhost${path}`, { headers }),
    { routes, notFound: notFoundRoute, Shell, environment, html },
  );

  return { response, body: await response.text(), fetch };
}

function readPageData(body: string): Record<string, unknown> {
  const json = /window\.__INITIAL_DATA__ = (.*?);?<\/script>/.exec(body)?.[1];

  return JSON.parse(json ?? "null");
}

describe("renderPage", () => {
  it("waits for the route's warm and embeds the router state and the records", async () => {
    const { response, body, fetch } = await render("/greeting");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(body).toContain("<h1>Greeting</h1>");
    expect(body).toContain('<script type="module" src="/entry.js">');

    const data = readPageData(body);
    expect(data.router).toEqual(
      expect.objectContaining({ href: "/greeting", routeId: "greeting" }),
    );
    expect(data.records).toEqual(
      expect.objectContaining({
        "client:root": expect.objectContaining({ greeting: "hello" }),
      }),
    );
  });

  it("renders the site frame with the current lens marked", async () => {
    const { body } = await render("/components/ds:Button");

    expect(body).toContain(
      '<main class="prism-site-layout-page grid intrinsic"',
    );
    expect(body).toMatch(/aria-current="true"[^>]*href="\/components"/);
  });

  it("answers a static redirect with its status and location", async () => {
    const { response } = await render("/old");

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("/components");
  });

  it("renders the not-found route with a 404", async () => {
    const { response, body } = await render("/nowhere");

    expect(response.status).toBe(404);
    expect(body).toContain("<h1>Not found</h1>");
  });

  it("answers 400 to a path that does not decode", async () => {
    const { response, body } = await render("/components/%E0%A4%A");

    expect(response.status).toBe(400);
    expect(body).toContain("<h1>Not found</h1>");
  });

  it("renders without data when a warm fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { response, body } = await render("/failing");

    expect(response.status).toBe(200);
    expect(body).toContain("<h1>Failing</h1>");
    expect(warn).toHaveBeenCalledWith(
      "Data for /failing failed; rendering without it.",
      expect.any(Error),
    );
    warn.mockRestore();
  });

  it("paints the stored theme on the document, and nothing else", async () => {
    expect((await render("/plain", { cookie: "theme=dark" })).body).toContain(
      '<html class="dark"',
    );
    expect(
      (await render("/plain", { cookie: "theme=<script>" })).body,
    ).not.toContain("<html class=");
  });
});
