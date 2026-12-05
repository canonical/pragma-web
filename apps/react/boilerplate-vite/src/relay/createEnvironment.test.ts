import { type ConcreteRequest, fetchQuery } from "relay-runtime";
import { RelayNetworkError } from "relay-runtime-network";
import { afterEach, describe, expect, it, vi } from "vitest";
import createEnvironment from "./createEnvironment.js";
import createServerEnvironment from "./createServerEnvironment.js";

/** A compiled query `query ViewerQuery { viewer { id name } }`. */
const viewerQuery: ConcreteRequest = {
  kind: "Request",
  fragment: {
    kind: "Fragment",
    name: "ViewerQuery",
    type: "Query",
    metadata: null,
    argumentDefinitions: [],
    selections: [
      {
        kind: "LinkedField",
        name: "viewer",
        alias: null,
        args: null,
        concreteType: "Viewer",
        plural: false,
        storageKey: null,
        selections: [
          {
            kind: "ScalarField",
            name: "id",
            alias: null,
            args: null,
            storageKey: null,
          },
          {
            kind: "ScalarField",
            name: "name",
            alias: null,
            args: null,
            storageKey: null,
          },
        ],
      },
    ],
  },
  operation: {
    kind: "Operation",
    name: "ViewerQuery",
    argumentDefinitions: [],
    selections: [
      {
        kind: "LinkedField",
        name: "viewer",
        alias: null,
        args: null,
        concreteType: "Viewer",
        plural: false,
        storageKey: null,
        selections: [
          {
            kind: "ScalarField",
            name: "id",
            alias: null,
            args: null,
            storageKey: null,
          },
          {
            kind: "ScalarField",
            name: "name",
            alias: null,
            args: null,
            storageKey: null,
          },
        ],
      },
    ],
  },
  params: {
    cacheID: "viewer",
    id: null,
    metadata: {},
    name: "ViewerQuery",
    operationKind: "query",
    text: "query ViewerQuery { viewer { id name } }",
  },
};

/** The same query with only `name`, which the mock schema's viewer has. */
const nameQuery: ConcreteRequest = {
  ...(JSON.parse(
    JSON.stringify(viewerQuery).replaceAll(
      '{"kind":"ScalarField","name":"id","alias":null,"args":null,"storageKey":null},',
      "",
    ),
  ) as ConcreteRequest),
  params: {
    ...viewerQuery.params,
    cacheID: "name",
    name: "NameQuery",
    text: "query NameQuery { viewer { name } }",
  } as ConcreteRequest["params"],
};

const viewer = { data: { viewer: { id: "v1", name: "Ada" } } };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createEnvironment", () => {
  it("posts each operation's text, name and variables to graphqlUrl as JSON", async () => {
    const fetchSpy = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json(viewer),
    );
    vi.stubGlobal("fetch", fetchSpy);
    const environment = createEnvironment({
      graphqlUrl: "https://example.test/graphql",
    });

    await expect(
      fetchQuery(environment, viewerQuery, {}).toPromise(),
    ).resolves.toEqual(viewer.data);
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("https://example.test/graphql");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("content-type")).toBe(
      "application/json",
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      operationName: "ViewerQuery",
      variables: {},
      query: "query ViewerQuery { viewer { id name } }",
    });
  });

  it("fails with the library's typed error on a non-2xx JSON answer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ data: null }, { status: 503 })),
    );
    const environment = createEnvironment({ graphqlUrl: "https://x.test/gql" });

    const failure = await fetchQuery(environment, viewerQuery, {})
      .toPromise()
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(RelayNetworkError);
    expect(failure).toMatchObject({ status: 503 });
  });

  it("fails with the library's typed error on an answer that is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<h1>Bad gateway</h1>", { status: 502 })),
    );
    const environment = createEnvironment({ graphqlUrl: "https://x.test/gql" });

    const failure = await fetchQuery(environment, viewerQuery, {})
      .toPromise()
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(RelayNetworkError);
    expect(failure).toMatchObject({ status: 502 });
  });

  it("fails an operation the endpoint answers with GraphQL errors only", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ errors: [{ message: "denied" }] })),
    );
    const environment = createEnvironment({ graphqlUrl: "https://x.test/gql" });

    await expect(
      fetchQuery(environment, viewerQuery, {}).toPromise(),
    ).rejects.toThrow("denied");
  });

  it("aborts the HTTP request when Relay cancels the operation", async () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init: RequestInit) => {
        signal = init.signal ?? undefined;
        return new Promise<Response>((_resolve, reject) => {
          signal?.addEventListener("abort", () => reject(signal?.reason));
        });
      }),
    );
    const environment = createEnvironment({ graphqlUrl: "https://x.test/gql" });
    const error = vi.fn();
    const subscription = fetchQuery(environment, viewerQuery, {}).subscribe({
      error,
    });

    await vi.waitFor(() => expect(signal).toBeDefined());
    subscription.unsubscribe();
    await Promise.resolve();

    expect(signal?.aborted).toBe(true);
    expect(error).not.toHaveBeenCalled();
  });

  it("runs operations against the mock schema without an endpoint", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    await expect(
      fetchQuery(createEnvironment({}), nameQuery, {}).toPromise(),
    ).resolves.toEqual({ viewer: { name: "Ada Lovelace" } });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("answers from the server's records once, then from the endpoint", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(viewer)),
    );
    const server = createServerEnvironment({
      graphqlUrl: "https://x.test/gql",
    });
    await fetchQuery(server.environment, viewerQuery, {}).toPromise();
    const records = JSON.parse(JSON.stringify(server.readRecords()));

    const fetchSpy = vi.fn(async () => Response.json(viewer));
    vi.stubGlobal("fetch", fetchSpy);
    const browser = createEnvironment({
      graphqlUrl: "https://x.test/gql",
      records,
    });

    await expect(
      fetchQuery(browser, viewerQuery, {}).toPromise(),
    ).resolves.toEqual(viewer.data);
    expect(fetchSpy).not.toHaveBeenCalled();

    await fetchQuery(
      browser,
      viewerQuery,
      {},
      {
        fetchPolicy: "network-only",
      },
    ).toPromise();
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it("stops replaying once replayUntil aborts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(viewer)),
    );
    const server = createServerEnvironment({
      graphqlUrl: "https://x.test/gql",
    });
    await fetchQuery(server.environment, viewerQuery, {}).toPromise();
    const records = JSON.parse(JSON.stringify(server.readRecords()));

    const fetchSpy = vi.fn(async () => Response.json(viewer));
    vi.stubGlobal("fetch", fetchSpy);
    const replay = new AbortController();
    const browser = createEnvironment({
      graphqlUrl: "https://x.test/gql",
      records,
      replayUntil: replay.signal,
    });
    replay.abort();

    await fetchQuery(browser, viewerQuery, {}).toPromise();

    expect(fetchSpy).toHaveBeenCalledOnce();
  });
});
