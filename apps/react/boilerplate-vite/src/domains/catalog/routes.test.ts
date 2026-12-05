import {
  Environment,
  type FetchFunction,
  Network,
  Observable,
  RecordSource,
  Store,
} from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import routes from "./routes.js";

/** An environment over the test's own network. */
function createEnvironment({
  fetchFunction,
}: {
  readonly fetchFunction: FetchFunction;
}): Environment {
  return new Environment({
    network: Network.create(fetchFunction),
    store: new Store(new RecordSource()),
  });
}

/** An environment whose network never answers, recording cancellation. */
function hangingEnvironment() {
  const cancelled = vi.fn();
  const environment = createEnvironment({
    fetchFunction: () => Observable.create(() => cancelled),
  });

  return { environment, cancelled };
}

function warm(
  environment: ReturnType<typeof createEnvironment>,
  signal: AbortSignal,
) {
  return routes.catalog.warm?.({}, {} as never, {
    signal,
    context: { environment },
  });
}

describe("catalog route", () => {
  it("cancels its query when the signal aborts", async () => {
    const { environment, cancelled } = hangingEnvironment();
    const controller = new AbortController();
    const warmed = warm(environment, controller.signal);

    controller.abort();

    await expect(warmed).resolves.toBeUndefined();
    expect(cancelled).toHaveBeenCalledOnce();
  });

  it("does not fetch at all when the signal has already aborted", async () => {
    const fetchFunction = vi.fn();
    const environment = createEnvironment({ fetchFunction });

    await expect(
      warm(environment, AbortSignal.abort()),
    ).resolves.toBeUndefined();
    expect(fetchFunction).not.toHaveBeenCalled();
  });

  it("fetches the first catalog page into the environment", async () => {
    const fetchFunction = vi.fn(() =>
      Observable.from({
        data: {
          viewer: {
            name: "Ada",
            products: {
              totalCount: 0,
              pageInfo: { hasNextPage: false },
              edges: [],
            },
          },
        },
      }),
    );
    const environment = createEnvironment({ fetchFunction });

    await warm(environment, new AbortController().signal);

    expect(fetchFunction).toHaveBeenCalledOnce();
  });

  it("rejects when the query fails", async () => {
    const environment = createEnvironment({
      fetchFunction: () => Observable.from(Promise.reject(new Error("down"))),
    });

    await expect(
      warm(environment, new AbortController().signal),
    ).rejects.toThrow("down");
  });

  it("stops listening for abort once the query completes or fails", async () => {
    const answered = new AbortController();
    const answeredRemove = vi.spyOn(answered.signal, "removeEventListener");
    await warm(
      createEnvironment({
        fetchFunction: () =>
          Observable.from({
            data: {
              viewer: {
                name: "Ada",
                products: {
                  totalCount: 0,
                  pageInfo: { hasNextPage: false },
                  edges: [],
                },
              },
            },
          }),
      }),
      answered.signal,
    );

    const failed = new AbortController();
    const failedRemove = vi.spyOn(failed.signal, "removeEventListener");
    await expect(
      warm(
        createEnvironment({
          fetchFunction: () =>
            Observable.from(Promise.reject(new Error("down"))),
        }),
        failed.signal,
      ),
    ).rejects.toThrow("down");

    expect(answeredRemove).toHaveBeenCalledWith("abort", expect.any(Function));
    expect(failedRemove).toHaveBeenCalledWith("abort", expect.any(Function));
  });
});
