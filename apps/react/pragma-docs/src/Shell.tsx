import type { ShellProps } from "@canonical/prism";
import { HeadProvider } from "@canonical/react-head";
import { Outlet, RouterProvider } from "@canonical/router-react";
import type { ReactElement } from "react";
import { RelayEnvironmentProvider } from "react-relay";
import formatDocumentTitle from "./formatDocumentTitle.js";
import type { AppRoutes, notFoundRoute } from "./routes.js";

/**
 * The application inside `#root`: its providers and the matched route. The
 * server renders it and the browser hydrates it with the same router and
 * context, which is what keeps the two renders the same.
 */
export default function Shell({
  router,
  context,
}: ShellProps<AppRoutes, typeof notFoundRoute>): ReactElement {
  return (
    <HeadProvider titleTemplate={formatDocumentTitle}>
      <RelayEnvironmentProvider environment={context.environment}>
        <RouterProvider router={router}>
          <Outlet fallback={<p>Loading…</p>} />
        </RouterProvider>
      </RelayEnvironmentProvider>
    </HeadProvider>
  );
}
