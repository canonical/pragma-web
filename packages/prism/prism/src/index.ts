/**
 * @canonical/prism — the site engine of Prism: a site's navigation, layout,
 * command palette and search page, read from the site's own route table; the
 * four projections that draw any thing of the graph from its slots, and the
 * provider through which a site replaces them for a class; text from the
 * graph with its mentions drawn as chips; and the helpers its routes fetch
 * their data with. The server step is at `@canonical/prism/server`.
 *
 * @packageDocumentation
 */

export {
  Card,
  type CardProps,
  type CardSlots,
  CardView,
  type CardViewProps,
} from "./lib/Card/index.js";
export {
  Chip,
  type ChipProps,
  type ChipSlots,
  ChipView,
  type ChipViewProps,
} from "./lib/Chip/index.js";
export {
  CommandPalette,
  type CommandPaletteProps,
} from "./lib/CommandPalette/index.js";
export type { Lens, PrismRouteMeta } from "./lib/lens/index.js";
export { Navigation, type NavigationProps } from "./lib/Navigation/index.js";
export {
  PageHeader,
  type PageHeaderProps,
  type PageHeaderSlots,
  PageHeaderView,
  type PageHeaderViewProps,
} from "./lib/PageHeader/index.js";
export {
  type Mention,
  Prism,
  type PrismProps,
  type ProjectionOverride,
  type ProjectionOverrides,
  type TextProps,
} from "./lib/Prism/index.js";
export { findMention, Prose, type ProseProps } from "./lib/Prose/index.js";
export {
  Row,
  type RowProps,
  type RowSlots,
  RowView,
  type RowViewProps,
} from "./lib/Row/index.js";
export type { PageData, ShellProps } from "./lib/renderPage/index.js";
export { SearchPage, type SearchPageProps } from "./lib/SearchPage/index.js";
export { SiteLayout, type SiteLayoutProps } from "./lib/SiteLayout/index.js";
export { warmSearch } from "./lib/search/index.js";
export { type WarmQueryOptions, warmQuery } from "./lib/warmQuery/index.js";
