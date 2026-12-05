/**
 * @canonical/prism — the site engine of Prism: a site's navigation, layout,
 * command palette and search page, read from the site's own route table, and
 * the helper its routes fetch their data with. The server step is at
 * `@canonical/prism/server`.
 *
 * @packageDocumentation
 */

export {
  CommandPalette,
  type CommandPaletteProps,
} from "./lib/CommandPalette/index.js";
export type { Lens, PrismRouteMeta } from "./lib/lens/index.js";
export { Navigation, type NavigationProps } from "./lib/Navigation/index.js";
export type { PageData, ShellProps } from "./lib/renderPage/index.js";
export { SearchPage, type SearchPageProps } from "./lib/SearchPage/index.js";
export { SiteLayout, type SiteLayoutProps } from "./lib/SiteLayout/index.js";
export { type WarmQueryOptions, warmQuery } from "./lib/warmQuery/index.js";
