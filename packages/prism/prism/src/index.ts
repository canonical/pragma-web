/**
 * @canonical/prism — the site engine of Prism: a site's navigation, layout,
 * command palette and search page, read from the site's own route table; the
 * four projections that draw any thing of the graph from its slots, and the
 * provider through which a site replaces them, or the component that draws
 * text from the graph; the lenses a site declares in its route table, over a
 * class of things or over the ontologies; and the helpers its routes fetch
 * their data with.
 * The server step is at `@canonical/prism/server`.
 *
 * @packageDocumentation
 */

export {
  Card,
  type CardProps,
  CardView,
  type CardViewProps,
} from "./lib/Card/index.js";
export {
  Chip,
  type ChipProps,
  ChipView,
  type ChipViewProps,
} from "./lib/Chip/index.js";
export {
  CommandPalette,
  type CommandPaletteProps,
} from "./lib/CommandPalette/index.js";
export {
  type DefinitionsLensOptions,
  type DefinitionsLensRoutes,
  definitionsLens,
} from "./lib/Definitions/index.js";
export {
  articleView,
  type EntityLensOptions,
  type EntityLensRoutes,
  type EntitySection,
  type EntityView,
  type EntityViewProps,
  type EntityViews,
  type EntityWarm,
  entityLens,
  factsView,
} from "./lib/EntityLens/index.js";
export type { Lens, PrismRouteMeta } from "./lib/lens/index.js";
export { Navigation, type NavigationProps } from "./lib/Navigation/index.js";
export {
  PageHeader,
  type PageHeaderProps,
  PageHeaderView,
  type PageHeaderViewProps,
} from "./lib/PageHeader/index.js";
export {
  type Mention,
  Prism,
  type PrismProps,
  type ProjectionOverrides,
  type TextProps,
} from "./lib/Prism/index.js";
export { findMention, Prose, type ProseProps } from "./lib/Prose/index.js";
export {
  Row,
  type RowProps,
  RowView,
  type RowViewProps,
} from "./lib/Row/index.js";
export type { PageData, ShellProps } from "./lib/renderPage/index.js";
export { SearchPage, type SearchPageProps } from "./lib/SearchPage/index.js";
export { SiteLayout, type SiteLayoutProps } from "./lib/SiteLayout/index.js";
export { warmSearch } from "./lib/search/index.js";
export { warmQuery } from "./lib/warmQuery/index.js";
