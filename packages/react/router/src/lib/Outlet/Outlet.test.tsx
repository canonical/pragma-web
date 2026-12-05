import type { WrapperComponentProps } from "@canonical/router-core";
import {
  createMemoryAdapter,
  createRouter,
  group,
  route,
  wrapper,
} from "@canonical/router-core";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import {
  Component,
  createElement,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useRoute from "../hooks/useRoute.js";
import RouterProvider from "../RouterProvider/Provider.js";
import Outlet from "./Outlet.js";

const routes = {
  home: route({
    url: "/",
    content: () => "home",
  }),
  lazy: route({
    url: "/lazy",
    content: () => {
      return <span>lazy</span>;
    },
  }),
};

describe("Outlet", () => {
  it("renders the current route output and wraps it in Suspense", async () => {
    const router = createRouter(routes, {
      adapter: createMemoryAdapter("/"),
    });

    render(
      <RouterProvider router={router}>
        <Outlet fallback={<span>loading</span>} />
      </RouterProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("home")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate("lazy");
    });

    await waitFor(() => {
      expect(screen.getByText("lazy")).toBeTruthy();
    });
  });

  it("renders the not-found route when the URL is unmatched", async () => {
    const notFoundRoute = route({
      url: "/404",
      content: () => <span>not found</span>,
    });

    const router = createRouter(routes, {
      adapter: createMemoryAdapter("/unknown"),
      notFound: notFoundRoute,
    });

    await router.load("/unknown");

    render(
      <RouterProvider router={router}>
        <Outlet />
      </RouterProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("not found")).toBeTruthy();
    });
  });

  it("renders nothing when no route has been loaded", () => {
    const emptyRoutes = {
      page: route({
        url: "/page",
        content: () => <span>page</span>,
      }),
    };

    const router = createRouter(emptyRoutes, {
      adapter: createMemoryAdapter("/unmatched"),
    });

    const { container } = render(
      <RouterProvider router={router}>
        <Outlet fallback={<span>loading</span>} />
      </RouterProvider>,
    );

    // No load has been called and the URL doesn't match, so Outlet is empty.
    expect(screen.queryByText("page")).toBeNull();
    expect(container).toBeTruthy();
  });
});

describe("Outlet hook ownership (AV-340)", () => {
  // Bare function components with intentionally different hook counts. Route
  // content and wrapper components must each get their own fiber; hooks they
  // call must never attach to Outlet's fiber.
  let manyHooksMounts = 0;

  function ManyHooksPage(): ReactElement {
    const [label] = useState(() => {
      manyHooksMounts += 1;

      return `many-hooks-mount-${manyHooksMounts}`;
    });
    const renderCount = useRef(0);

    useEffect(() => {
      // Present purely to give this component a third hook.
    }, []);

    renderCount.current += 1;

    return <span>{label}</span>;
  }

  function FewHooksPage(): ReactElement {
    const [label] = useState("few-hooks");

    return <span>{label}</span>;
  }

  const hookRoutes = {
    many: route({ url: "/", content: ManyHooksPage }),
    few: route({ url: "/few", content: FewHooksPage }),
  };

  let hadActFlag: boolean;
  let previousActFlag: unknown;

  beforeEach(() => {
    manyHooksMounts = 0;

    const actGlobal = globalThis as { IS_REACT_ACT_ENVIRONMENT?: unknown };

    hadActFlag = "IS_REACT_ACT_ENVIRONMENT" in actGlobal;
    previousActFlag = actGlobal.IS_REACT_ACT_ENVIRONMENT;
    actGlobal.IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    const actGlobal = globalThis as { IS_REACT_ACT_ENVIRONMENT?: unknown };

    if (hadActFlag) {
      actGlobal.IS_REACT_ACT_ENVIRONMENT = previousActFlag;
    } else {
      delete actGlobal.IS_REACT_ACT_ENVIRONMENT;
    }
  });

  it("navigates between bare-component routes with different hook counts", async () => {
    const router = createRouter(hookRoutes, {
      adapter: createMemoryAdapter("/"),
    });
    // A raw root with an `onUncaughtError` spy: React 19 reports uncaught
    // render errors (such as "Rendered fewer hooks than expected") there
    // instead of rethrowing, so a console/error-boundary-free assertion needs
    // the root option.
    const onUncaughtError = vi.fn();
    const container = document.createElement("div");

    document.body.appendChild(container);

    const root = createRoot(container, { onUncaughtError });

    await act(async () => {
      root.render(
        <RouterProvider router={router}>
          <Outlet />
        </RouterProvider>,
      );
    });

    await waitFor(() => {
      expect(container.textContent).toContain("many-hooks-mount-1");
    });

    // More hooks -> fewer hooks: the direction React 19 throws on.
    await act(async () => {
      await router.navigate("few");
    });

    expect(onUncaughtError.mock.calls.map((call) => String(call[0]))).toEqual(
      [],
    );
    expect(container.textContent).toContain("few-hooks");

    // And back: fewer -> more.
    await act(async () => {
      await router.navigate("many");
    });

    expect(onUncaughtError.mock.calls.map((call) => String(call[0]))).toEqual(
      [],
    );
    expect(container.textContent).toContain("many-hooks");

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it("supports hooks in wrapper components across navigation", async () => {
    // The PAGES here declare NO hooks, deliberately.
    //
    // An earlier version of this test wrapped ManyHooksPage and FewHooksPage
    // in a SINGLE one-hook shell, so the hook-count difference came from the
    // PAGES. That version would have passed with wrappers reverted to direct
    // calls: Outlet would have owned exactly one wrapper hook on both routes,
    // and the difference React saw would have been the page half — already
    // covered by the test above. The wrapper half was unguarded.
    //
    // Here the pages contribute nothing and the SHELLS differ in hook count,
    // so any change in Outlet's own hook list is attributable to the wrappers
    // alone. Outlet is not keyed (only the Suspense inside it is), so its
    // fiber survives navigation — which is precisely why hooks attributed to
    // it, rather than to the wrapper's own fiber, break on the next render.
    function HookFreePage(): ReactElement {
      return <span>page</span>;
    }

    function ManyHooksShell({
      children,
    }: WrapperComponentProps<ReactNode>): ReactElement {
      const [shellId] = useState("many-hooks-shell");
      const renderCount = useRef(0);

      useEffect(() => {
        // Present only to give this shell a third hook.
      }, []);

      renderCount.current += 1;

      return <div data-testid={shellId}>{children}</div>;
    }

    function FewHooksShell({
      children,
    }: WrapperComponentProps<ReactNode>): ReactElement {
      const [shellId] = useState("few-hooks-shell");

      return <div data-testid={shellId}>{children}</div>;
    }

    const manyShell = wrapper<ReactNode>({
      id: "many-shell",
      component: ManyHooksShell,
    });
    const fewShell = wrapper<ReactNode>({
      id: "few-shell",
      component: FewHooksShell,
    });
    const wrappedRoutes = {
      many: route({
        url: "/",
        content: HookFreePage,
        wrappers: [manyShell] as const,
      }),
      few: route({
        url: "/few",
        content: HookFreePage,
        wrappers: [fewShell] as const,
      }),
    };
    const router = createRouter(wrappedRoutes, {
      adapter: createMemoryAdapter("/"),
    });
    const onUncaughtError = vi.fn();
    const container = document.createElement("div");

    document.body.appendChild(container);

    const root = createRoot(container, { onUncaughtError });

    await act(async () => {
      root.render(
        <RouterProvider router={router}>
          <Outlet />
        </RouterProvider>,
      );
    });

    await waitFor(() => {
      expect(
        container.querySelector('[data-testid="many-hooks-shell"]'),
      ).toBeTruthy();
    });

    // Three wrapper hooks -> one: the direction React 19 throws on.
    await act(async () => {
      await router.navigate("few");
    });

    expect(onUncaughtError.mock.calls.map((call) => String(call[0]))).toEqual(
      [],
    );
    expect(
      container.querySelector('[data-testid="few-hooks-shell"]'),
    ).toBeTruthy();

    // And back: one -> three.
    await act(async () => {
      await router.navigate("many");
    });

    expect(onUncaughtError.mock.calls.map((call) => String(call[0]))).toEqual(
      [],
    );
    expect(
      container.querySelector('[data-testid="many-hooks-shell"]'),
    ).toBeTruthy();

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it("renders element-creating arrow content identically to bare components", async () => {
    function GreetingPage({
      params,
    }: {
      readonly params: { readonly name: string };
    }): ReactElement {
      return <span>hello-{params.name}</span>;
    }

    const mixedRoutes = {
      bare: route({ url: "/bare/:name", content: GreetingPage }),
      arrow: route({
        url: "/arrow/:name",
        content: (props) =>
          createElement(GreetingPage, { params: props.params }),
      }),
    };
    const router = createRouter(mixedRoutes, {
      adapter: createMemoryAdapter("/bare/world"),
    });

    render(
      <RouterProvider router={router}>
        <Outlet />
      </RouterProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("hello-world")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate("arrow", { params: { name: "world" } });
    });

    await waitFor(() => {
      expect(screen.getByText("hello-world")).toBeTruthy();
    });
  });

  it("remounts route content with fresh hook state when navigating away and back", async () => {
    const router = createRouter(hookRoutes, {
      adapter: createMemoryAdapter("/"),
    });

    render(
      <RouterProvider router={router}>
        <Outlet />
      </RouterProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("many-hooks-mount-1")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate("few");
    });

    await waitFor(() => {
      expect(screen.getByText("few-hooks")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate("many");
    });

    // The rendered content is keyed by route name, so returning to the route
    // remounts its content with fresh hook state (a second useState
    // initializer run), rather than reusing the previous state.
    await waitFor(() => {
      expect(screen.getByText("many-hooks-mount-2")).toBeTruthy();
    });
  });
});

describe("Outlet wrapper persistence", () => {
  // Each mount of a layer takes the next number from its own counter, so the
  // number it shows tells a remount from a surviving instance.
  function createCountedLayer(label: string): {
    readonly Layer: (props: WrapperComponentProps<ReactNode>) => ReactElement;
    readonly Page: () => ReactElement;
  } {
    let mounts = 0;

    function useMountNumber(): number {
      const [mount] = useState(() => {
        mounts += 1;

        return mounts;
      });

      return mount;
    }

    function Layer({ children }: WrapperComponentProps<ReactNode>) {
      const mount = useMountNumber();
      const [clicks, setClicks] = useState(0);

      return (
        <section aria-label={label}>
          <button type="button" onClick={() => setClicks(clicks + 1)}>
            {`${label} mount ${mount} clicks ${clicks}`}
          </button>
          {children}
        </section>
      );
    }

    function Page() {
      const mount = useMountNumber();

      return <p>{`${label} mount ${mount}`}</p>;
    }

    return { Layer, Page };
  }

  async function renderRoutes<
    const TRoutes extends Parameters<typeof createRouter>[0],
  >(routeMap: TRoutes, initialUrl: string) {
    const router = createRouter(routeMap, {
      adapter: createMemoryAdapter(initialUrl),
    });

    await act(async () => {
      await router.load(initialUrl);
      render(
        <RouterProvider router={router}>
          <Outlet fallback={<span>loading</span>} />
        </RouterProvider>,
      );
    });

    return router;
  }

  it("keeps a shared wrapper's state and DOM across grouped sibling routes", async () => {
    const shell = createCountedLayer("shell");
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: shell.Layer,
    });
    const { overview, graph } = group(shellWrapper, {
      overview: route({ url: "/", content: () => <p>overview</p> }),
      graph: route({ url: "/graph", content: () => <p>graph</p> }),
    });
    const router = await renderRoutes({ overview, graph }, "/");
    const shellRegion = screen.getByRole("region", { name: "shell" });

    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button").textContent).toBe(
      "shell mount 1 clicks 1",
    );

    await act(async () => {
      await router.navigate("graph");
    });

    expect(screen.getByText("graph")).toBeTruthy();
    expect(screen.getByRole("button").textContent).toBe(
      "shell mount 1 clicks 1",
    );
    expect(screen.getByRole("region", { name: "shell" })).toBe(shellRegion);
  });

  it("remounts route content inside a shared wrapper", async () => {
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: ({ children }) => <section>{children}</section>,
    });
    const page = createCountedLayer("page");
    const { first, second } = group(shellWrapper, {
      first: route({ url: "/", content: page.Page }),
      second: route({ url: "/second", content: page.Page }),
    });
    const router = await renderRoutes({ first, second }, "/");

    expect(screen.getByText("page mount 1")).toBeTruthy();

    await act(async () => {
      await router.navigate("second");
    });

    expect(screen.getByText("page mount 2")).toBeTruthy();
  });

  it("remounts a wrapper that the next route does not share", async () => {
    const shell = createCountedLayer("shell");
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: shell.Layer,
    });
    const router = await renderRoutes(
      {
        wrapped: route({
          url: "/",
          content: () => <p>wrapped</p>,
          wrappers: [shellWrapper] as const,
        }),
        bare: route({ url: "/bare", content: () => <p>bare</p> }),
      },
      "/",
    );

    fireEvent.click(screen.getByRole("button"));

    await act(async () => {
      await router.navigate("bare");
    });

    expect(screen.queryByRole("button")).toBeNull();

    await act(async () => {
      await router.navigate("wrapped");
    });

    expect(screen.getByRole("button").textContent).toBe(
      "shell mount 2 clicks 0",
    );
  });

  it("keeps only the shared outer wrapper when inner wrappers differ", async () => {
    const outer = createCountedLayer("outer");
    const inner = createCountedLayer("inner");
    const outerWrapper = wrapper<ReactNode>({
      id: "outer",
      component: outer.Layer,
    });
    const firstInner = wrapper<ReactNode>({
      id: "first-inner",
      component: inner.Layer,
    });
    const secondInner = wrapper<ReactNode>({
      id: "second-inner",
      component: inner.Layer,
    });
    const { first, second } = group(outerWrapper, {
      first: route({
        url: "/",
        content: () => <p>first</p>,
        wrappers: [firstInner] as const,
      }),
      second: route({
        url: "/second",
        content: () => <p>second</p>,
        wrappers: [secondInner] as const,
      }),
    });
    const router = await renderRoutes({ first, second }, "/");

    fireEvent.click(screen.getByText("outer mount 1 clicks 0"));
    fireEvent.click(screen.getByText("inner mount 1 clicks 0"));

    await act(async () => {
      await router.navigate("second");
    });

    expect(screen.getByText("outer mount 1 clicks 1")).toBeTruthy();
    expect(screen.getByText("inner mount 2 clicks 0")).toBeTruthy();
    expect(screen.getByText("second")).toBeTruthy();
  });

  it("keeps a wrapper shared with the not-found route", async () => {
    const shell = createCountedLayer("shell");
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: shell.Layer,
    });
    const { home, missing } = group(shellWrapper, {
      home: route({ url: "/", content: () => <p>home</p> }),
      missing: route({ url: "/404", content: () => <p>not found</p> }),
    });
    const router = createRouter(
      { home },
      { adapter: createMemoryAdapter("/"), notFound: missing },
    );

    await act(async () => {
      await router.load("/");
      render(
        <RouterProvider router={router}>
          <Outlet fallback={<span>loading</span>} />
        </RouterProvider>,
      );
    });

    fireEvent.click(screen.getByRole("button"));

    await act(async () => {
      await router.load("/missing");
    });

    expect(screen.getByText("not found")).toBeTruthy();
    expect(screen.getByRole("button").textContent).toBe(
      "shell mount 1 clicks 1",
    );
  });

  it("remounts a shared wrapper that moves to another position", async () => {
    const shell = createCountedLayer("shell");
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: shell.Layer,
    });
    const frameWrapper = wrapper<ReactNode>({
      id: "frame",
      component: ({ children }) => <div>{children}</div>,
    });
    const router = await renderRoutes(
      {
        first: route({
          url: "/",
          content: () => <p>first</p>,
          wrappers: [shellWrapper] as const,
        }),
        second: route({
          url: "/second",
          content: () => <p>second</p>,
          wrappers: [frameWrapper, shellWrapper] as const,
        }),
      },
      "/",
    );

    await act(async () => {
      await router.navigate("second");
    });

    expect(screen.getByRole("button").textContent).toBe(
      "shell mount 2 clicks 0",
    );
  });

  it("shows the fallback while a wrapper suspends", async () => {
    let resolveShell: (value: string) => void = () => {};
    const shellReady = new Promise<string>((resolve) => {
      resolveShell = resolve;
    });
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: function SuspendingShell({ children }) {
        return (
          <section>
            <h2>{use(shellReady)}</h2>
            {children}
          </section>
        );
      },
    });

    await renderRoutes(
      {
        home: route({
          url: "/",
          content: () => <p>home</p>,
          wrappers: [shellWrapper] as const,
        }),
      },
      "/",
    );

    expect(screen.getByText("loading")).toBeTruthy();
    expect(screen.queryByText("home")).toBeNull();

    await act(async () => {
      resolveShell("shell ready");
      await shellReady;
    });

    expect(await screen.findByText("shell ready")).toBeTruthy();
    expect(screen.getByText("home")).toBeTruthy();
  });

  it("keeps a shared wrapper rendered while the next content suspends", async () => {
    let resolveSecond: (value: string) => void = () => {};
    const secondReady = new Promise<string>((resolve) => {
      resolveSecond = resolve;
    });
    const shell = createCountedLayer("shell");
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: shell.Layer,
    });
    const { first, second } = group(shellWrapper, {
      first: route({ url: "/", content: () => <p>first</p> }),
      second: route({
        url: "/second",
        content: function SuspendingPage() {
          return <p>{use(secondReady)}</p>;
        },
      }),
    });
    const router = await renderRoutes({ first, second }, "/");

    fireEvent.click(screen.getByRole("button"));

    await act(async () => {
      await router.navigate("second");
    });

    expect(screen.getByText("loading")).toBeTruthy();
    // `getByRole` skips hidden elements, so the shell is still on screen.
    expect(screen.getByRole("button")).toBeTruthy();
    expect(screen.getByRole("button").textContent).toBe(
      "shell mount 1 clicks 1",
    );

    await act(async () => {
      resolveSecond("second");
      await secondReady;
    });

    expect(await screen.findByText("second")).toBeTruthy();
    expect(screen.getByRole("button").textContent).toBe(
      "shell mount 1 clicks 1",
    );
  });

  it("hydrates server output and keeps the shared wrapper afterwards", async () => {
    const shellWrapper = wrapper<ReactNode>({
      id: "shell",
      component: ({ children }) => (
        <section aria-label="shell">{children}</section>
      ),
    });
    const { overview, graph } = group(shellWrapper, {
      overview: route({ url: "/", content: () => <p>overview</p> }),
      graph: route({ url: "/graph", content: () => <p>graph</p> }),
    });
    const routeMap = { overview, graph };
    const serverRouter = createRouter(routeMap);

    await serverRouter.load("/");

    const container = document.createElement("div");

    container.innerHTML = renderToString(
      <RouterProvider router={serverRouter}>
        <Outlet fallback={<span>loading</span>} />
      </RouterProvider>,
    );
    document.body.appendChild(container);

    const serverShell = container.querySelector("section");
    const clientRouter = createRouter(routeMap, {
      adapter: createMemoryAdapter("/"),
    });

    await clientRouter.load("/");

    const onRecoverableError = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;

    try {
      await act(async () => {
        root = hydrateRoot(
          container,
          <RouterProvider router={clientRouter}>
            <Outlet fallback={<span>loading</span>} />
          </RouterProvider>,
          { onRecoverableError },
        );
      });

      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(container.querySelector("section")).toBe(serverShell);
      expect(container.textContent).toContain("overview");

      await act(async () => {
        await clientRouter.navigate("graph");
      });

      expect(container.querySelector("section")).toBe(serverShell);
      expect(container.textContent).toContain("graph");
    } finally {
      act(() => {
        root?.unmount();
      });
      container.remove();
    }
  });

  it("updates content in place when only the params change", async () => {
    const page = createCountedLayer("item");

    function Item({ params }: { readonly params: { readonly id: string } }) {
      return (
        <>
          <page.Page />
          <span>{`item ${params.id}`}</span>
        </>
      );
    }

    // The counted page sits inside `Item`, so it remounts only if `Item` does.
    const router = await renderRoutes(
      { item: route({ url: "/items/:id", content: Item }) },
      "/items/1",
    );

    expect(screen.getByText("item 1")).toBeTruthy();

    await act(async () => {
      await router.navigate("item", { params: { id: "2" } });
    });

    expect(screen.getByText("item 2")).toBeTruthy();
    expect(screen.getByText("item mount 1")).toBeTruthy();
  });

  describe("an error boundary inside a shared wrapper", () => {
    interface BoundaryProps {
      readonly children: ReactNode;
      readonly resetKey?: string;
    }

    interface BoundaryState {
      readonly error: unknown | null;
      readonly resetKey?: string;
    }

    class Boundary extends Component<BoundaryProps, BoundaryState> {
      state: BoundaryState = { error: null, resetKey: this.props.resetKey };

      static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
        return { error };
      }

      static getDerivedStateFromProps(
        props: BoundaryProps,
        state: BoundaryState,
      ): BoundaryState | null {
        return props.resetKey === state.resetKey
          ? null
          : { error: null, resetKey: props.resetKey };
      }

      render(): ReactNode {
        return this.state.error === null ? this.props.children : <p>crashed</p>;
      }
    }

    function Crash(): ReactElement {
      throw new Error("crash");
    }

    function routesWith(
      component: (props: WrapperComponentProps<ReactNode>) => ReactElement,
    ) {
      const { broken, healthy } = group(
        wrapper<ReactNode>({ id: "section", component }),
        {
          broken: route({ url: "/", content: Crash }),
          healthy: route({ url: "/healthy", content: () => <p>healthy</p> }),
        },
      );

      return { broken, healthy };
    }

    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("stays in its error state on a sibling route", async () => {
      const router = await renderRoutes(
        routesWith(({ children }) => <Boundary>{children}</Boundary>),
        "/",
      );

      expect(screen.getByText("crashed")).toBeTruthy();

      await act(async () => {
        await router.navigate("healthy");
      });

      expect(screen.getByText("crashed")).toBeTruthy();
      expect(screen.queryByText("healthy")).toBeNull();
    });

    it("recovers on a sibling route when it resets on href", async () => {
      function ResettingSection({
        children,
      }: WrapperComponentProps<ReactNode>) {
        const { href } = useRoute();

        return <Boundary resetKey={href}>{children}</Boundary>;
      }

      const router = await renderRoutes(routesWith(ResettingSection), "/");

      expect(screen.getByText("crashed")).toBeTruthy();

      await act(async () => {
        await router.navigate("healthy");
      });

      expect(screen.getByText("healthy")).toBeTruthy();
    });
  });
});
