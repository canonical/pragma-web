import { describe, expect, it, vi } from "vitest";
import createRouter from "./createRouter.js";
import group from "./group.js";
import redirect from "./redirect.js";
import resolveRoute from "./resolveRoute.js";
import route from "./route.js";
import StatusResponse from "./StatusResponse.js";
import warmRoute from "./warmRoute.js";
import wrapper from "./wrapper.js";

const context = { environment: "request environment" };

function navigation(signal = new AbortController().signal) {
  return { signal, context };
}

/** Resolve `url` against a one-route map whose hooks are the test's. */
function answerFor(
  url: string,
  hooks: {
    readonly layoutWarm?: (...args: unknown[]) => unknown;
    readonly pageWarm?: (...args: unknown[]) => unknown;
  },
) {
  const layout = wrapper({
    id: "layout",
    component: ({ children }) => children,
    warm: hooks.layoutWarm as never,
  });
  const { item } = group(layout, {
    item: route({
      url: "/items/:id",
      content: () => "item",
      warm: hooks.pageWarm as never,
    }),
  });
  const { notFound } = group(layout, {
    notFound: route({ url: "/not-found", content: () => "missing" }),
  });

  return resolveRoute(createRouter({ item }, { notFound }), url);
}

describe("warmRoute", () => {
  it("waits for the wrapper and route hooks, passing what the router passes", async () => {
    const order: string[] = [];
    const layoutWarm = vi.fn(async () => {
      await Promise.resolve();
      order.push("layout");
    });
    const pageWarm = vi.fn(async () => {
      await Promise.resolve();
      order.push("page");
    });
    const answer = answerFor("/items/a%20b", { layoutWarm, pageWarm });
    const signal = new AbortController().signal;

    await expect(warmRoute(answer, navigation(signal))).resolves.toBe(answer);
    expect(order).toEqual(["layout", "page"]);
    expect(layoutWarm).toHaveBeenCalledWith({ id: "a b" }, { signal, context });
    expect(pageWarm).toHaveBeenCalledWith(
      { id: "a b" },
      {},
      { signal, context },
    );
  });

  it("gives wrappers empty params when the not-found route cannot re-match the URL", async () => {
    const layoutWarm = vi.fn();

    const signal = new AbortController().signal;

    await warmRoute(
      answerFor("/elsewhere", { layoutWarm }),
      navigation(signal),
    );

    expect(layoutWarm).toHaveBeenCalledWith({}, { signal, context });
  });

  it("turns a redirect thrown by a hook into a redirect answer", async () => {
    const answer = answerFor("/items/1", {
      pageWarm: () => redirect("/login?from=%2Fitems%2F1", 302),
    });

    await expect(warmRoute(answer, navigation())).resolves.toEqual({
      kind: "redirect",
      status: 302,
      location: "/login?from=%2Fitems%2F1",
    });
  });

  it("sets the status a hook throws, in the answer and its state", async () => {
    const answer = answerFor("/items/1", {
      pageWarm: async () => {
        throw new StatusResponse(403);
      },
    });

    await expect(warmRoute(answer, navigation())).resolves.toMatchObject({
      kind: "render",
      status: 403,
      state: { routeId: "item", status: 403 },
    });
  });

  it("takes the status of a thrown Response", async () => {
    const answer = answerFor("/items/1", {
      pageWarm: () => {
        throw new Response(null, { status: 410 });
      },
    });

    await expect(warmRoute(answer, navigation())).resolves.toMatchObject({
      status: 410,
    });
  });

  it("lets the first decision in time win, as the router does", async () => {
    const answer = answerFor("/items/1", {
      layoutWarm: async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        throw new StatusResponse(503);
      },
      pageWarm: async () => redirect("/elsewhere"),
    });

    await expect(warmRoute(answer, navigation())).resolves.toEqual({
      kind: "redirect",
      status: 302,
      location: "/elsewhere",
    });
  });

  it("applies a redirect at once, though a slower hook outlasts the signal", async () => {
    const answer = answerFor("/items/1", {
      layoutWarm: async () => redirect("/login", 302),
      pageWarm: () => new Promise((resolve) => setTimeout(resolve, 500)),
    });

    await expect(
      warmRoute(answer, navigation(AbortSignal.timeout(50))),
    ).resolves.toEqual({ kind: "redirect", status: 302, location: "/login" });
  });

  it("applies a redirect thrown synchronously, as the router does", async () => {
    const pageWarm = vi.fn();
    const answer = answerFor("/items/1", {
      layoutWarm: () => redirect("/login", 307),
      pageWarm,
    });

    await expect(warmRoute(answer, navigation())).resolves.toEqual({
      kind: "redirect",
      status: 307,
      location: "/login",
    });
    expect(pageWarm).not.toHaveBeenCalled();
  });

  it("answers a thrown 3xx Response with a Location as a redirect", async () => {
    const answer = answerFor("/items/1", {
      pageWarm: async () => {
        throw new Response(null, {
          status: 307,
          headers: { location: "/moved" },
        });
      },
    });

    await expect(warmRoute(answer, navigation())).resolves.toEqual({
      kind: "redirect",
      status: 307,
      location: "/moved",
    });
  });

  it("takes only the status of a 3xx Response without a Location", async () => {
    const answer = answerFor("/items/1", {
      pageWarm: async () => {
        throw new Response(null, { status: 304 });
      },
    });

    await expect(warmRoute(answer, navigation())).resolves.toMatchObject({
      kind: "render",
      status: 304,
    });
  });

  it("hands any other failure to onError and renders", async () => {
    const failure = new Error("network down");
    const onError = vi.fn();
    const answer = answerFor("/items/1", {
      layoutWarm: async () => {
        throw failure;
      },
    });

    await expect(warmRoute(answer, { ...navigation(), onError })).resolves.toBe(
      answer,
    );
    expect(onError).toHaveBeenCalledWith(failure);
  });

  it("hands a synchronous failure to onError and renders", async () => {
    const failure = new Error("broken hook");
    const onError = vi.fn();
    const answer = answerFor("/items/1", {
      pageWarm: () => {
        throw failure;
      },
    });

    await expect(warmRoute(answer, { ...navigation(), onError })).resolves.toBe(
      answer,
    );
    expect(onError).toHaveBeenCalledWith(failure);
  });

  it("stops waiting when the signal aborts", async () => {
    const controller = new AbortController();
    const answer = answerFor("/items/1", {
      pageWarm: () => new Promise(() => {}),
    });
    const warmed = warmRoute(answer, navigation(controller.signal));

    controller.abort();

    await expect(warmed).resolves.toBe(answer);
  });

  it("does not wait at all when the signal has already aborted", async () => {
    const answer = answerFor("/items/1", {
      pageWarm: () => new Promise(() => {}),
    });

    await expect(
      warmRoute(answer, navigation(AbortSignal.abort())),
    ).resolves.toBe(answer);
  });

  it("returns a redirect, or a render with no match, unchanged", async () => {
    const redirectAnswer = {
      kind: "redirect",
      status: 301,
      location: "/",
    } as const;
    const rejected = {
      kind: "render",
      status: 400,
      match: null,
      state: null,
    } as const;

    await expect(warmRoute(redirectAnswer, navigation())).resolves.toBe(
      redirectAnswer,
    );
    await expect(warmRoute(rejected, navigation())).resolves.toBe(rejected);
  });
});
