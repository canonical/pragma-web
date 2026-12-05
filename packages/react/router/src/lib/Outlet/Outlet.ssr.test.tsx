import type { WrapperComponentProps } from "@canonical/router-core";
import { createRouter, group, route, wrapper } from "@canonical/router-core";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import RouterProvider from "../RouterProvider/Provider.js";
import Outlet from "./Outlet.js";

function Shell({ children }: WrapperComponentProps<ReactNode>) {
  return (
    <section>
      <h1>shell</h1>
      {children}
    </section>
  );
}

function Panel({ children }: WrapperComponentProps<ReactNode>) {
  return (
    <article>
      <h2>panel</h2>
      {children}
    </article>
  );
}

describe("Outlet on the server", () => {
  it("renders route content inside its wrappers, outermost first", async () => {
    const { overview } = group(
      wrapper<ReactNode>({ id: "shell", component: Shell }),
      {
        overview: route({
          url: "/",
          content: () => <p>overview</p>,
          wrappers: [
            wrapper<ReactNode>({ id: "panel", component: Panel }),
          ] as const,
        }),
      },
    );
    const router = createRouter({ overview });

    await router.load("/");

    const html = renderToString(
      <RouterProvider router={router}>
        <Outlet fallback={<span>loading</span>} />
      </RouterProvider>,
    );
    const shellAt = html.indexOf("shell");
    const panelAt = html.indexOf("panel");
    const overviewAt = html.indexOf("overview");

    expect(html).not.toContain("loading");
    expect(shellAt).toBeGreaterThanOrEqual(0);
    expect(panelAt).toBeGreaterThan(shellAt);
    expect(overviewAt).toBeGreaterThan(panelAt);
  });
});
