import { route } from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import { type ReactElement, use } from "react";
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

interface TestContext {
  readonly environment: Environment;
}

/** The environment the site put in the router's context. */
const environmentOf = (context: unknown): Environment =>
  (context as TestContext).environment;

let releaseGuard: () => void = () => {};

const routes = {
  ...siteRoutes,
  greeting: route({
    url: "/greeting",
    content: () => <h1>Greeting</h1>,
    warm: (_params, _search, { context, signal }) =>
      warmQuery(environmentOf(context), query, {}, { signal }),
  }),
  failing: route({
    url: "/failing",
    content: () => <h1>Failing</h1>,
    warm: () => Promise.reject(new Error("graph down")),
  }),
  guarded: route({
    url: "/guarded",
    content: () => <h1>Secret</h1>,
    // A guard that answers only after the deadline, with a redirect.
    warm: () =>
      new Promise<void>((_resolve, reject) => {
        releaseGuard = () =>
          reject(
            new Response(null, {
              status: 302,
              headers: { location: "/login" },
            }),
          );
      }),
  }),
} as const;

const html =
  '<!doctype html><html><head><script type="module" src="/entry.js"></script></head><body><div id="root"></div></body></html>';

function Shell({
  router,
  context,
}: ShellProps<typeof routes, typeof notFoundRoute>): ReactElement {
  return (
    <RelayEnvironmentProvider environment={environmentOf(context)}>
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

async function render(
  path: string,
  init: RequestInit = {},
  data: () => unknown = () => ({ answers: ["from the site"] }),
) {
  const { environment, fetch } = createEnvironment();
  const response = await renderPage(
    new Request(`http://localhost${path}`, init),
    {
      routes,
      notFound: notFoundRoute,
      Shell,
      context: { environment },
      data,
      html,
    },
  );

  return { response, body: await response.text(), fetch };
}

function readPageData(body: string): Record<string, unknown> {
  const json = /window\.__INITIAL_DATA__ = (.*?);?<\/script>/.exec(body)?.[1];

  return JSON.parse(json ?? "null");
}

describe("renderPage", () => {
  it("waits for the route's warm and embeds the router state and the site's data", async () => {
    const data = vi.fn(() => ({ answers: ["from the site"] }));
    const { response, body, fetch } = await render("/greeting", {}, data);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("cache-control")).toBe("private, no-cache");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(data).toHaveBeenCalledTimes(1);
    expect(body).toContain("<h1>Greeting</h1>");
    expect(body).toContain('<script type="module" src="/entry.js">');
    expect(readPageData(body)).toEqual({
      router: expect.objectContaining({
        href: "/greeting",
        routeId: "greeting",
      }),
      data: { answers: ["from the site"] },
    });
  });

  it("escapes the embedded data so it cannot close its script", async () => {
    const { body } = await render("/plain", {}, () => ({
      text: "</script><script>alert(1)</script>",
    }));

    expect(body).not.toContain("</script><script>alert(1)");
    expect(readPageData(body).data).toEqual({
      text: "</script><script>alert(1)</script>",
    });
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

  it("answers 400 to a path that does not decode, with the not-found route", async () => {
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

  it("fails closed with a 503 when a warm outlasts the deadline, even a guard about to redirect", async () => {
    const { environment } = createEnvironment();
    const answering = renderPage(new Request("http://localhost/guarded"), {
      routes,
      notFound: notFoundRoute,
      Shell,
      context: { environment },
      data: () => null,
      html,
    });

    // The deadline is real time: AbortSignal.timeout ignores fake timers.
    const response = await answering;
    releaseGuard();

    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("5");
    expect(await response.text()).not.toContain("Secret");
  }, 10_000);

  it("answers 503 when the deadline passes while the shell renders", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { environment } = createEnvironment();
    const never = new Promise<never>(() => {});
    // A shell that waits outside any Suspense boundary never completes.
    function WaitingShell(): ReactElement {
      return use(never);
    }

    const response = await renderPage(new Request("http://localhost/plain"), {
      routes,
      notFound: notFoundRoute,
      Shell: WaitingShell,
      context: { environment },
      data: () => null,
      html,
    });

    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("5");
    vi.restoreAllMocks();
  }, 10_000);

  it("throws the abort when the client goes away while the data loads", async () => {
    const controller = new AbortController();
    const { environment } = createEnvironment();
    const answering = renderPage(
      new Request("http://localhost/guarded", { signal: controller.signal }),
      {
        routes,
        notFound: notFoundRoute,
        Shell,
        context: { environment },
        data: () => null,
        html,
      },
    );

    controller.abort(new Error("client gone"));

    await expect(answering).rejects.toThrow("client gone");
  });

  it("applies the site's middleware, as the browser's router does", async () => {
    const { environment } = createEnvironment();
    const response = await renderPage(new Request("http://localhost/plain"), {
      routes,
      notFound: notFoundRoute,
      middleware: [
        (current) =>
          current.url === "/plain"
            ? {
                ...current,
                warm: () => {
                  throw new Response(null, {
                    status: 302,
                    headers: { location: "/elsewhere" },
                  });
                },
              }
            : current,
      ],
      Shell,
      context: { environment },
      data: () => null,
      html,
    });

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/elsewhere");
  });

  it("answers HEAD with the headers alone, and 405 to other methods", async () => {
    const head = await render("/plain", { method: "HEAD" });
    expect(head.response.status).toBe(200);
    expect(head.body).toBe("");

    const post = await render("/plain", { method: "POST", body: "x" });
    expect(post.response.status).toBe(405);
    expect(post.response.headers.get("allow")).toBe("GET, HEAD");
  });

  it("paints the stored theme on the document, and nothing else", async () => {
    expect(
      (await render("/plain", { headers: { cookie: "theme=dark" } })).body,
    ).toContain('<html class="dark"');
    expect(
      (await render("/plain", { headers: { cookie: "theme=<script>" } })).body,
    ).not.toContain("<html class=");
  });
});
