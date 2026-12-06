import { I18nProvider } from "@canonical/i18n-react";
import { HeadProvider } from "@canonical/react-head";
import type { Router } from "@canonical/router-core";
import { Outlet, RouterProvider } from "@canonical/router-react";
import type { ReactElement } from "react";
import { RelayEnvironmentProvider } from "react-relay";
import type { Environment } from "relay-runtime";
import { catalogs, i18nConfig } from "#i18n";
import { LoadingMessage, ServerThemeContext } from "#lib";
import formatDocumentTitle from "./formatDocumentTitle.js";
import type { AppRoutes, notFoundRoute } from "./routes.js";

export interface ShellProps {
  /** The page's Relay environment, the same one the router's `warm` uses. */
  readonly environment: Environment;
  /** The page's router, already holding the matched route. */
  readonly router: Router<AppRoutes, typeof notFoundRoute>;
  /** The locale to render in. */
  readonly locale: string;
  /** The theme stored in the `theme` cookie, for the server's HTML. */
  readonly theme: "light" | "dark" | undefined;
}

/**
 * The application inside `#root`: its providers and the matched route. The
 * server renders it and the browser hydrates it with the same props, which is
 * what keeps the two renders the same.
 */
export default function Shell({
  environment,
  router,
  locale,
  theme,
}: ShellProps): ReactElement {
  return (
    <I18nProvider config={i18nConfig} catalogs={catalogs} locale={locale}>
      <HeadProvider titleTemplate={formatDocumentTitle}>
        <RelayEnvironmentProvider environment={environment}>
          <ServerThemeContext.Provider value={theme}>
            <RouterProvider router={router}>
              <Outlet fallback={<LoadingMessage />} />
            </RouterProvider>
          </ServerThemeContext.Provider>
        </RelayEnvironmentProvider>
      </HeadProvider>
    </I18nProvider>
  );
}
