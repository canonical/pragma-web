/**
 * The catalog's tier filter contract: which tiers the catalog shows, in what
 * order, and the search params that carry the filter state through the URL
 * (read the same way on the server and on the client, so the first client
 * render matches the server's markup). Server-safe: no React, no CSS.
 */

import type { StandardSchemaV1 } from "@canonical/router-core";
import { COMPONENT_TIERS, findComponentTier } from "#lib/graphBindings";

/**
 * The tiers the catalog shows, in display order: the deployment's
 * `COMPONENT_TIERS`. A component in any other tier (Apps/LXD,
 * Apps/Launchpad, …) or with no tier is left out of the catalog.
 */
export const CATALOG_TIERS = COMPONENT_TIERS;

export type CatalogTier = (typeof CATALOG_TIERS)[number];
export type CatalogTierSlug = CatalogTier["slug"];

/** The two filter treatments under review: multi-select chips, or tabs. */
export const CATALOG_FILTER_VARIANTS = ["chips", "tabs"] as const;
export type CatalogFilterVariant = (typeof CATALOG_FILTER_VARIANTS)[number];

/**
 * The entry presentations under review: screenshot tiles with names (the
 * default), a list of names only, or cards.
 */
export const CATALOG_LAYOUTS = ["thumbnails", "list", "cards"] as const;
export type CatalogLayout = (typeof CATALOG_LAYOUTS)[number];

/** How entries are arranged: one plain list, or under their category. */
export const CATALOG_GROUPINGS = ["none", "category"] as const;
export type CatalogGrouping = (typeof CATALOG_GROUPINGS)[number];

/** The tabs variant's tier when `?tier=` names none: the first, Global. */
export const DEFAULT_TAB_TIER: CatalogTierSlug = CATALOG_TIERS[0].slug;

/** The catalog's search params, normalised: unknown values fall back. */
export interface CatalogSearch {
  /** `?filters=` — the filter treatment; `chips` unless `tabs` is asked for. */
  readonly filters: CatalogFilterVariant;
  /**
   * `?layout=` — the entry presentation; `thumbnails` unless `list` or
   * `cards` is asked for. `flat`, the earlier name, reads as `thumbnails`.
   */
  readonly layout: CatalogLayout;
  /**
   * `?groups=` — `category` puts entries under their category (the "By
   * category" switch); anything else, or nothing, is one plain list.
   */
  readonly groups: CatalogGrouping;
  /** `?tier=` — the tabs variant's one tier; `DEFAULT_TAB_TIER` when absent. */
  readonly tier: CatalogTierSlug;
  /**
   * `?tiers=` — the chips variant's selected tiers, comma-separated, in
   * `CATALOG_TIERS` order. Empty means all on: every chip pressed and every
   * tier shown. A slug that is no longer a tier (the retired Site Web
   * Components) is ignored.
   */
  readonly tiers: readonly CatalogTierSlug[];
}

/** The tier that matches this graph tier name, when the catalog shows it. */
export const findCatalogTier = (
  name: string | null | undefined,
): CatalogTier | undefined => findComponentTier(name);

/**
 * Normalise raw search values: unknown `filters` and `layout` read as their
 * defaults, an unknown `tier` as Global, and unknown `tiers` entries are
 * dropped. Never rejects, so a stale or hand-edited URL still renders.
 */
export const parseCatalogSearch = (
  record: Readonly<Record<string, unknown>>,
): CatalogSearch => {
  const listed =
    typeof record.tiers === "string" ? record.tiers.split(",") : [];
  return {
    filters: record.filters === "tabs" ? "tabs" : "chips",
    groups: record.groups === "category" ? "category" : "none",
    layout:
      CATALOG_LAYOUTS.find((layout) => layout === record.layout) ??
      "thumbnails",
    tier:
      CATALOG_TIERS.find((entry) => entry.slug === record.tier)?.slug ??
      DEFAULT_TAB_TIER,
    tiers: normaliseCatalogTiers(
      CATALOG_TIERS.filter((entry) => listed.includes(entry.slug)).map(
        (entry) => entry.slug,
      ),
    ),
  };
};

/** Every tier's slug, in display order: the "all on" selection. */
const ALL_TIER_SLUGS: readonly CatalogTierSlug[] = CATALOG_TIERS.map(
  (tier) => tier.slug,
);

/**
 * The chips' state as `?tiers=` carries it: the selected tiers, in display
 * order, with "all on" (every tier, or none listed) as the empty list. A
 * selection that is empty or complete is all on.
 */
const normaliseCatalogTiers = (
  tiers: Iterable<CatalogTierSlug>,
): CatalogTierSlug[] => {
  const chosen = new Set(tiers);
  const ordered = ALL_TIER_SLUGS.filter((slug) => chosen.has(slug));
  return ordered.length === ALL_TIER_SLUGS.length ? [] : ordered;
};

/** The tiers the chips show as pressed: every tier when all are on. */
export const pressedCatalogTiers = (
  tiers: readonly CatalogTierSlug[],
): readonly CatalogTierSlug[] => (tiers.length === 0 ? ALL_TIER_SLUGS : tiers);

/** `?tiers=` for a selection; `null` (no param) when all tiers are on. */
export const formatCatalogTiers = (
  tiers: Iterable<CatalogTierSlug>,
): string | null => {
  const value = normaliseCatalogTiers(tiers).join(",");
  return value === "" ? null : value;
};

/**
 * The chips' transitions, over the `?tiers=` list (empty is all on). From
 * all on, a click isolates that tier. Later clicks add a tier or remove a
 * pressed one; turning the last one off, or the last one on, returns to all
 * on. Invert swaps the pressed and unpressed tiers; it is not offered when
 * all are on, and inverting to nothing also returns to all on.
 */
export const toggleCatalogTier = (
  selected: readonly CatalogTierSlug[],
  slug: CatalogTierSlug,
): CatalogTierSlug[] => {
  if (selected.length === 0) return [slug];
  return normaliseCatalogTiers(
    selected.includes(slug)
      ? selected.filter((entry) => entry !== slug)
      : [...selected, slug],
  );
};

export const invertCatalogTiers = (
  selected: readonly CatalogTierSlug[],
): CatalogTierSlug[] =>
  normaliseCatalogTiers(
    ALL_TIER_SLUGS.filter(
      (slug) => !pressedCatalogTiers(selected).includes(slug),
    ),
  );

/** The components route's search schema (Standard Schema v1, normalising). */
export const catalogSearchSchema: StandardSchemaV1<unknown, CatalogSearch> = {
  "~standard": {
    version: 1,
    vendor: "pragma-docs",
    validate: (value: unknown) => ({
      value: parseCatalogSearch(
        (value ?? {}) as Readonly<Record<string, unknown>>,
      ),
    }),
  },
};
