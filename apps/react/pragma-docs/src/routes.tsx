import type { PrismRouteMeta } from "@canonical/prism";
import { Head } from "@canonical/react-head";
import { group, route, wrapper } from "@canonical/router-core";
import { useRouterState } from "@canonical/router-react";
import type { ReactElement, ReactNode } from "react";
import type { Environment } from "relay-runtime";
import { JourneyViewProvider, journeysRoutes } from "#addons/journeys";
import { accountRoutes } from "#domains/account";
import { componentsRoutes } from "#domains/components";
import { lensRoutes } from "#domains/lenses";
import {
  definitionsRoutes,
  LensFilterProvider,
} from "#domains/lenses/definitions";
import { standardsRoutes } from "#domains/lenses/standards";
import { marketingRoutes } from "#domains/marketing";
import { playgroundRoutes } from "#domains/playground";
import { searchRoutes } from "#domains/search";
import type { StripSlots } from "#lib/ModeStrip";
import type { PageVariant } from "#lib/ShellToolbar";
import { SiteFrame } from "#lib/SiteFrame";
import type { PageContents } from "#lib/SiteNavigation";

/**
 * Every page but the 404 sits in the site frame. The Definitions lens's
 * filter and the Journeys lens's view are shared by the mode strip, which
 * the frame draws, and the page; their providers enclose both.
 */
const siteLayout = wrapper<ReactElement>({
  id: "site",
  component: ({ children }: { children: ReactNode }) => (
    <LensFilterProvider>
      <JourneyViewProvider>
        <SiteFrame>{children}</SiteFrame>
      </JourneyViewProvider>
    </LensFilterProvider>
  ),
});

/**
 * The page for an address no route answers: one that matches nothing (404),
 * or one that does not decode or whose search its route rejects (400).
 */
function NotFoundPage(): ReactElement {
  const status = useRouterState(({ location }) => location.status);

  return status === 400 ? (
    <section>
      <Head title="Bad request" />
      <h1>Bad request</h1>
      <p>The address could not be read.</p>
    </section>
  ) : (
    <section>
      <Head title="Page not found" />
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
    </section>
  );
}

const notFoundRoute = route({ url: "/not-found", content: NotFoundPage });

/**
 * The route table. A lens is its routes: its list route carries
 * `meta.lens` (label, icon, shortcut), and its other routes name the list
 * route in `meta.lensOf`. Journeys is an add-on rather than a core lens, wired
 * in here by hand like the others.
 */
const appRoutes = group(siteLayout, {
  ...marketingRoutes,
  ...accountRoutes,
  ...playgroundRoutes,
  ...componentsRoutes,
  ...definitionsRoutes,
  ...standardsRoutes,
  ...journeysRoutes,
  ...lensRoutes,
  ...searchRoutes,
});

export type AppRoutes = typeof appRoutes;

/** What a route of this site may carry in its `meta`. */
export interface SiteRouteMeta extends PrismRouteMeta {
  /** What the route puts in the mode strip. */
  readonly strip?: StripSlots;
  /**
   * The ways the page can be shown, for the toolbar's Version select. Absent
   * on a page with one view.
   */
  readonly variants?: readonly PageVariant[];
  /** The page's in-page index, which the side navigation lists under it. */
  readonly contents?: PageContents;
}

declare module "@canonical/router-react" {
  interface RouterRegister {
    routes: AppRoutes;
    meta: SiteRouteMeta;
    context: { readonly environment: Environment };
  }
}

export { appRoutes, notFoundRoute };
