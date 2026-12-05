import {
  type ConcreteRequest,
  createOperationDescriptor,
  type FetchFunction,
  fetchQuery,
} from "relay-runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createEnvironment } from "./createEnvironment.js";
import { readRecords } from "./readRecords.js";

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

const viewer = { data: { viewer: { id: "v1", name: "Ada" } } };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createEnvironment", () => {
  it("posts each operation's text, name and variables to graphqlUrl", async () => {
    const fetchSpy = vi.fn(async () => Response.json(viewer));
    vi.stubGlobal("fetch", fetchSpy);
    const environment = createEnvironment({
      graphqlUrl: "https://example.test/graphql",
    });

    await expect(
      fetchQuery(environment, viewerQuery, {}).toPromise(),
    ).resolves.toEqual(viewer.data);
    expect(fetchSpy).toHaveBeenCalledWith("https://example.test/graphql", {
      signal: expect.any(AbortSignal),
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        query: "query ViewerQuery { viewer { id name } }",
        operationName: "ViewerQuery",
        variables: {},
      }),
    });
  });

  it("fails an operation with the status of a response that is not 2xx", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<h1>Bad gateway</h1>", { status: 502 })),
    );
    const environment = createEnvironment({ graphqlUrl: "https://x.test/gql" });

    await expect(
      fetchQuery(environment, viewerQuery, {}).toPromise(),
    ).rejects.toThrow("answered 502");
  });

  it("fails an operation whose 2xx response is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html></html>", { status: 200 })),
    );
    const environment = createEnvironment({ graphqlUrl: "https://x.test/gql" });

    await expect(
      fetchQuery(environment, viewerQuery, {}).toPromise(),
    ).rejects.toThrow(SyntaxError);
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

    subscription.unsubscribe();
    await Promise.resolve();

    expect(signal?.aborted).toBe(true);
    expect(error).not.toHaveBeenCalled();
  });

  it("runs operations through fetchFunction instead of an endpoint", async () => {
    const fetchFunction = vi.fn<FetchFunction>(async () => viewer);
    const environment = createEnvironment({ fetchFunction });

    await fetchQuery(environment, viewerQuery, {}).toPromise();

    expect(fetchFunction).toHaveBeenCalledOnce();
  });

  it("starts from the records another environment's store held", async () => {
    const server = createEnvironment({ fetchFunction: async () => viewer });
    await fetchQuery(server, viewerQuery, {}).toPromise();

    const fetchFunction = vi.fn<FetchFunction>();
    const browser = createEnvironment({
      fetchFunction,
      records: readRecords(server),
    });
    const operation = createOperationDescriptor(viewerQuery, {});

    expect(browser.check(operation).status).toBe("available");
    expect(browser.lookup(operation.fragment).data).toEqual(viewer.data);
    expect(fetchFunction).not.toHaveBeenCalled();
  });

  it("starts with only the root record without records", () => {
    const environment = createEnvironment({ fetchFunction: vi.fn() });

    expect(Object.keys(readRecords(environment))).toEqual(["client:root"]);
  });
});
