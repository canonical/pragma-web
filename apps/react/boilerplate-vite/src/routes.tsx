import { useTranslation } from "@canonical/i18n-react";
import { Head } from "@canonical/react-head";
import {
  group,
  type RouteMiddleware,
  redirect,
  route,
  wrapper,
} from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import type { Environment } from "relay-runtime";
import { accountRoutes } from "#domains/account";
import { catalogRoutes } from "#domains/catalog";
import { contactRoutes } from "#domains/contact";
import { DashboardLayout, dashboardRoutes } from "#domains/dashboard";
import { marketingRoutes } from "#domains/marketing";
import { TopBar } from "#lib";

const protectedPaths = new Set(["/account"]);

function hasDemoAuth(search: unknown): boolean {
  const authValue = (search as Record<string, unknown>)?.auth;

  return authValue === "1";
}

export function withAuth(loginPath: string): RouteMiddleware {
  return (currentRoute) => {
    if (!protectedPaths.has(currentRoute.url)) {
      return currentRoute;
    }

    const currentWarm = currentRoute.warm;

    return {
      ...currentRoute,
      warm: (params, search, navigation) => {
        if (!hasDemoAuth(search)) {
          const from = currentRoute.render(params);

          redirect(`${loginPath}?from=${encodeURIComponent(from)}`, 302);
        }

        return currentWarm?.(params, search, navigation);
      },
    };
  };
}

/**
 * The outer frame of every page except the 404: the top bar, then whichever
 * page layout the route's group adds inside it.
 */
const topBarLayout = wrapper<ReactElement>({
  id: "top-bar-layout",
  component: ({ children }: { children: ReactNode }) => (
    <div className="page-frame">
      <TopBar />
      {children}
    </div>
  ),
});

/**
 * The public pages' layout: one constrained column under the top bar. It is a
 * `.surface`, the context the design system's components read their colours
 * from.
 */
const publicLayout = wrapper<ReactElement>({
  id: "public-layout",
  component: ({ children }: { children: ReactNode }) => (
    <main className="subgrid public-content surface">{children}</main>
  ),
});

/** The dashboard's layout: the application shell and its side navigation. */
const applicationLayout = wrapper<ReactElement>({
  id: "application-layout",
  component: DashboardLayout,
});

function NotFoundPage(): ReactElement {
  const { t } = useTranslation();

  return (
    <section className="surface">
      <Head title={t("notFound.heading")} />
      <h1>{t("notFound.heading")}</h1>
      <p>{t("notFound.body")}</p>
    </section>
  );
}

const notFoundRoute = route({
  url: "/not-found",
  content: NotFoundPage,
});

const [guide, home] = group(
  topBarLayout,
  group(publicLayout, [marketingRoutes.guide, marketingRoutes.home] as const),
);

const [account, login] = group(
  topBarLayout,
  group(publicLayout, [accountRoutes.account, accountRoutes.login] as const),
);

const [contact] = group(
  topBarLayout,
  group(publicLayout, [contactRoutes.contact] as const),
);

const [catalog] = group(
  topBarLayout,
  group(publicLayout, [catalogRoutes.catalog] as const),
);

const [dashboard, dashboardInstances, dashboardSettings] = group(
  topBarLayout,
  group(applicationLayout, [
    dashboardRoutes.dashboard,
    dashboardRoutes.dashboardInstances,
    dashboardRoutes.dashboardSettings,
  ] as const),
);

// Static redirect route: matched entirely from the URL, no content — the
// router (and the server's `resolveRoute`) answers with a real 301. Static
// redirects accept 301 or 308 only; runtime redirect() covers the 302 family.
const legacyHome = route({
  url: "/home",
  redirect: "/",
  status: 301,
});

const appRoutes = {
  guide,
  home,
  legacyHome,
  account,
  login,
  contact,
  catalog,
  dashboard,
  dashboardInstances,
  dashboardSettings,
} as const;

export type AppRoutes = typeof appRoutes;

declare module "@canonical/router-react" {
  interface RouterRegister {
    routes: AppRoutes;
    context: { readonly environment: Environment };
  }
}

export const middleware = [withAuth("/login")] as const;

export { appRoutes, notFoundRoute };
