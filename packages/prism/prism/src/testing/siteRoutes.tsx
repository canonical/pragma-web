import { group, route, wrapper } from "@canonical/router-core";
import { Outlet } from "@canonical/router-react";
import type { ReactElement, ReactNode } from "react";
import { Navigation } from "../lib/Navigation/index.js";
import { SiteLayout } from "../lib/SiteLayout/index.js";

const site = wrapper<ReactElement>({
  id: "site",
  component: ({ children }: { children: ReactNode }) => (
    <SiteLayout navigation={<Navigation />}>{children}</SiteLayout>
  ),
});

/**
 * A small site: three lenses, declared out of their order, an item page
 * that names its lens in `meta.lensOf` and is home to the design system's
 * blocks, a token page home to tokens by the class's IRI, a static redirect
 * and a not-found route, under one layout wrapper so the frame stays
 * mounted across navigation.
 */
export const siteRoutes = {
  ...group(site, {
    standards: route({
      url: "/standards",
      content: () => <h1>Standards</h1>,
      meta: { lens: { label: "Code standards", order: 3 } },
    }),
    home: route({
      url: "/",
      content: () => <h1>Home</h1>,
      meta: { lens: { label: "Home", order: 1, shortcut: "1" } },
    }),
    components: route({
      url: "/components",
      content: () => <h1>Components</h1>,
      meta: {
        lens: {
          label: "Components",
          order: 2,
          shortcut: "2",
          icon: <svg aria-hidden="true" data-icon="components" />,
        },
      },
    }),
    component: route({
      url: "/components/:uri",
      content: ({ params }) => <h1>Component {params.uri}</h1>,
      meta: { lensOf: "components", home: "ds:UIBlock" },
    }),
    token: route({
      url: "/tokens/:uri",
      content: ({ params }) => <h1>Token {params.uri}</h1>,
      meta: { home: "https://ds.canonical.com/Token" },
    }),
    plain: route({ url: "/plain", content: () => <h1>Plain</h1> }),
  }),
  legacy: route({ url: "/old", redirect: "/components", status: 301 }),
} as const;

export const notFoundRoute = route({
  url: "/not-found",
  content: () => <h1>Not found</h1>,
});

/** The site's outlet, as a test renders it inside a `RouterProvider`. */
export function SiteOutlet(): ReactElement {
  return <Outlet fallback={<p>Loading</p>} />;
}
