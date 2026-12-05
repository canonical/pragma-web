import { describe, expect, it, vi } from "vitest";
import dispatchWarm from "./dispatchWarm.js";
import group from "./group.js";
import route from "./route.js";
import wrapper from "./wrapper.js";

function itemMatch(hooks: {
  readonly layoutWarm?: (...args: unknown[]) => unknown;
  readonly pageWarm?: (...args: unknown[]) => unknown;
}) {
  const layout = wrapper({
    id: "layout",
    component: ({ children }) => children,
    warm: hooks.layoutWarm as never,
  });
  const [item] = group(layout, [
    route({
      url: "/items/:id",
      content: () => "item",
      warm: hooks.pageWarm as never,
    }),
  ] as const);

  return {
    route: item,
    url: new URL("http://x/items/a%20b"),
    params: { id: "a b" },
    search: {},
  };
}

const navigation = {
  signal: new AbortController().signal,
  context: undefined,
};

describe("dispatchWarm", () => {
  it("runs the wrappers' hooks with raw params, then the route's", async () => {
    const calls: string[] = [];
    const layoutWarm = vi.fn(() => calls.push("layout"));
    const pageWarm = vi.fn(() => calls.push("page"));

    await dispatchWarm(
      itemMatch({ layoutWarm, pageWarm }),
      navigation,
      vi.fn(),
    );

    expect(calls).toEqual(["layout", "page"]);
    expect(layoutWarm).toHaveBeenCalledWith({ id: "a b" }, navigation);
    expect(pageWarm).toHaveBeenCalledWith({ id: "a b" }, {}, navigation);
  });

  it("hands each asynchronous rejection to onRejection and still settles", async () => {
    const failure = new Error("failed");
    const onRejection = vi.fn();

    await expect(
      dispatchWarm(
        itemMatch({ pageWarm: () => Promise.reject(failure) }),
        navigation,
        onRejection,
      ),
    ).resolves.toBeUndefined();
    expect(onRejection).toHaveBeenCalledWith(failure);
  });

  it("lets a synchronous throw propagate and run no later hook", () => {
    const pageWarm = vi.fn();
    const failure = new Error("sync");

    expect(() =>
      dispatchWarm(
        itemMatch({
          layoutWarm: () => {
            throw failure;
          },
          pageWarm,
        }),
        navigation,
        vi.fn(),
      ),
    ).toThrow(failure);
    expect(pageWarm).not.toHaveBeenCalled();
  });
});
