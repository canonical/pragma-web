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
import warmQuery from "./warmQuery.js";

const selections = [
  {
    alias: null,
    args: null,
    kind: "ScalarField",
    name: "greeting",
    storageKey: null,
  },
] as const;

/** What relay-compiler emits for `query GreetingQuery { greeting }`. */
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

type Answer = (sink: {
  next: (response: GraphQLResponse) => void;
  complete: () => void;
  error: (error: Error) => void;
}) => (() => void) | undefined;

function createEnvironment(answer: Answer) {
  const fetch = vi.fn(() =>
    Observable.create<GraphQLResponse>((sink) => answer(sink)),
  );
  const environment = new Environment({
    network: Network.create(fetch),
    store: new Store(new RecordSource()),
  });

  return { environment, fetch };
}

const hello: Answer = (sink) => {
  sink.next({ data: { greeting: "hello" } });
  sink.complete();
  return undefined;
};

describe("warmQuery", () => {
  it("fetches a missing answer into the store and settles when it is there", async () => {
    const { environment, fetch } = createEnvironment(hello);

    await warmQuery(environment, query, {});

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(environment.getStore().getSource().get("client:root")).toEqual(
      expect.objectContaining({ greeting: "hello" }),
    );
  });

  it("fetches nothing when the store already holds the answer", async () => {
    const { environment, fetch } = createEnvironment(hello);

    await warmQuery(environment, query, {});
    await warmQuery(environment, query, {});

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects when the query fails", async () => {
    const { environment } = createEnvironment((sink) => {
      sink.error(new Error("down"));
      return undefined;
    });

    await expect(warmQuery(environment, query, {})).rejects.toThrow("down");
  });

  it("stops the fetch and settles when the signal aborts", async () => {
    const cancel = vi.fn();
    const { environment, fetch } = createEnvironment(() => cancel);
    const controller = new AbortController();

    const warming = warmQuery(
      environment,
      query,
      {},
      {
        signal: controller.signal,
      },
    );
    controller.abort();

    await expect(warming).resolves.toBeUndefined();
    expect(cancel).toHaveBeenCalledTimes(1);

    await warmQuery(environment, query, {}, { signal: controller.signal });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
