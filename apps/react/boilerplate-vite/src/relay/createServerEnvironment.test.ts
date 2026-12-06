import type { ConcreteRequest } from "relay-runtime";
import { fetchQuery } from "relay-runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import createServerEnvironment from "./createServerEnvironment.js";

/** A compiled query `query NameQuery { viewer { name } }`. */
const nameQuery = {
  kind: "Request",
  fragment: {
    kind: "Fragment",
    name: "NameQuery",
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
    name: "NameQuery",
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
    cacheID: "name",
    id: null,
    metadata: {},
    name: "NameQuery",
    operationKind: "query",
    text: "query NameQuery { viewer { name } }",
  },
} as ConcreteRequest;

describe("createServerEnvironment", () => {
  it("records each response the request's operations receive, and nothing else", async () => {
    const { environment, readRecords } = createServerEnvironment({});

    expect(readRecords()).toEqual([]);
    await fetchQuery(environment, nameQuery, {}).toPromise();

    expect(readRecords()).toEqual([
      expect.objectContaining({
        operation: expect.objectContaining({ name: "NameQuery" }),
        payload: { data: { viewer: { name: "Ada Lovelace" } } },
      }),
    ]);
  });

  it("keeps each request's records apart", async () => {
    const first = createServerEnvironment({});
    const second = createServerEnvironment({});
    await fetchQuery(first.environment, nameQuery, {}).toPromise();

    expect(second.readRecords()).toEqual([]);
  });

  it("leaves out a failed answer, so its error never reaches the page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { errors: [{ message: "upstream exploded" }] },
          { status: 500 },
        ),
      ),
    );
    const { environment, readRecords } = createServerEnvironment({
      graphqlUrl: "https://x.test/gql",
    });

    await fetchQuery(environment, nameQuery, {})
      .toPromise()
      .catch(() => undefined);

    expect(readRecords()).toEqual([]);
  });

  it("leaves out an answer with errors and no data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ errors: [{ message: "denied" }] })),
    );
    const { environment, readRecords } = createServerEnvironment({
      graphqlUrl: "https://x.test/gql",
    });

    await fetchQuery(environment, nameQuery, {})
      .toPromise()
      .catch(() => undefined);

    expect(readRecords()).toEqual([]);
  });

  it("leaves out an answer with data and errors, so its error text never reaches the page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          data: { viewer: null },
          errors: [{ message: "SECRET_UPSTREAM_ERROR" }],
        }),
      ),
    );
    const { environment, readRecords } = createServerEnvironment({
      graphqlUrl: "https://x.test/gql",
    });

    await fetchQuery(environment, nameQuery, {})
      .toPromise()
      .catch(() => undefined);

    expect(readRecords()).toEqual([]);
  });

  it("records a successful answer from the endpoint", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ data: { viewer: { name: "Grace" } } })),
    );
    const { environment, readRecords } = createServerEnvironment({
      graphqlUrl: "https://x.test/gql",
    });

    await fetchQuery(environment, nameQuery, {}).toPromise();

    expect(readRecords()).toEqual([
      expect.objectContaining({
        payload: { data: { viewer: { name: "Grace" } } },
      }),
    ]);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});
