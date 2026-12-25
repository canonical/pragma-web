import path from "node:path";
import { pathToFileURL } from "node:url";
import type renderControlsPage from "../fixtures/renderControlsPage.js";
import type renderGoldenPage from "../fixtures/renderGoldenPage.js";
import type renderGuidePage from "../fixtures/renderGuidePage.js";
import type renderLongTablePage from "../fixtures/renderLongTablePage.js";
import type renderMachinesPage from "../fixtures/renderMachinesPage.js";
import type renderPrototypesPage from "../fixtures/renderPrototypesPage.js";
import type renderQueryPage from "../fixtures/renderQueryPage.js";
import type renderPage from "../scenarios/renderPage.js";
import { SERVER_PAGES_FOLDER } from "./constants.js";

/** What each page compiled for a server renders with. */
type ServerPages = {
  readonly renderPage: typeof renderPage;
  readonly renderControlsPage: typeof renderControlsPage;
  readonly renderGoldenPage: typeof renderGoldenPage;
  readonly renderGuidePage: typeof renderGuidePage;
  readonly renderLongTablePage: typeof renderLongTablePage;
  readonly renderMachinesPage: typeof renderMachinesPage;
  readonly renderQueryPage: typeof renderQueryPage;
  readonly renderPrototypesPage: typeof renderPrototypesPage;
};

/**
 * Load one of the pages `buildServerPages` compiled for a server.
 *
 * @param name - The page's render function, by name.
 * @returns The function, which answers the markup a server sends.
 */
export default async function loadServerPage<TName extends keyof ServerPages>(
  name: TName,
): Promise<ServerPages[TName]> {
  const built = pathToFileURL(
    path.resolve(SERVER_PAGES_FOLDER, `${name}.js`),
  ).href;
  const module: { readonly default: ServerPages[TName] } = await import(
    /* @vite-ignore */ built
  );
  return module.default;
}
