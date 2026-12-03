import { describe, expectTypeOf, it } from "vitest";
import createMemoryAdapter from "./createMemoryAdapter.js";
import createRouter from "./createRouter.js";
import route from "./route.js";
import type { NavigationContext, RouterContext } from "./types.js";
import wrapper from "./wrapper.js";

interface TestEnvironment {
  readonly id: string;
}

interface TestContext {
  readonly environment: TestEnvironment;
}

declare module "./types.js" {
  interface RouterRegister {
    context: TestContext;
  }
}

const layout = wrapper({
  id: "layout",
  component: ({ children }) => children,
  warm: (params, navigation) => {
    expectTypeOf(params).toEqualTypeOf<Readonly<Record<string, string>>>();
    expectTypeOf(navigation.context).toEqualTypeOf<TestContext>();
  },
});

const routes = {
  entity: route({
    url: "/entities/:uri",
    content: ({ params }) => params.uri,
    wrappers: [layout],
    warm: (params, _search, { signal, context }) => {
      expectTypeOf(params).toEqualTypeOf<{ readonly uri: string }>();
      expectTypeOf(signal).toEqualTypeOf<AbortSignal>();
      expectTypeOf(context.environment).toEqualTypeOf<TestEnvironment>();
    },
  }),
};

const context: TestContext = { environment: { id: "request-1" } };

describe("RouterRegister context", () => {
  it("types the context every warm receives", () => {
    expectTypeOf<RouterContext>().toEqualTypeOf<TestContext>();
    expectTypeOf<NavigationContext>().toEqualTypeOf<{
      readonly signal: AbortSignal;
      readonly context: TestContext;
    }>();
  });

  it("requires the context option once a context is declared", () => {
    createRouter(routes, { adapter: createMemoryAdapter("/"), context });

    // @ts-expect-error options are required
    createRouter(routes);

    // @ts-expect-error context is required
    createRouter(routes, { adapter: createMemoryAdapter("/") });

    // @ts-expect-error context has the declared type
    createRouter(routes, { context: { environment: { id: 1 } } });
  });

  it("keeps route names and params inferred", () => {
    const router = createRouter(routes, { context });

    // @ts-expect-error unknown route name
    router.buildPath("entities", { params: { uri: "a" } });
    expectTypeOf(router.routes.entity.parse("/entities/a")).toEqualTypeOf<{
      readonly uri: string;
    } | null>();
  });
});
