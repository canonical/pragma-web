/**
 * The catalog's tier filter contract: which tiers the catalog shows, in what
 * order, and the search params that carry the filter state through the URL
 * (read the same way on the server and on the client, so the first client
 * render matches the server's markup). Server-safe: no React, no CSS.
 */

import type { StandardSchemaV1 } from "@canonical/router-core";
import { COMPONENT_TIERS } from "#lib/graphBindings";

/**
 * The tiers the catalog shows, in display order: the deployment's
 * `COMPONENT_TIERS`. A component in any other tier (Apps/LXD,
 * Apps/Launchpad, …) or with no tier is left out of the catalog.
 */
export const CATALOG_TIERS = COMPONENT_TIERS;

export type CatalogTier = (typeof CATALOG_TIERS)[number];
export type CatalogTierName = CatalogTier["name"];
export type CatalogTierSlug = CatalogTier["slug"];

/** The two filter treatments under review: multi-select chips, or tabs. */
export const CATALOG_FILTER_VARIANTS = ["chips", "tabs"] as const;
export type CatalogFilterVariant = (typeof CATALOG_FILTER_VARIANTS)[number];

/** The two entry presentations under review: flat entries, or cards. */
export const CATALOG_LAYOUTS = ["flat", "cards"] as const;
export type CatalogLayout = (typeof CATALOG_LAYOUTS)[number];

/** The tabs variant's tier when `?tier=` names none: the first, Global. */
export const DEFAULT_TAB_TIER: CatalogTierSlug = CATALOG_TIERS[0].slug;

/** The catalog's search params, normalised: unknown values fall back. */
export interface CatalogSearch {
  /** `?filters=` — the filter treatment; `chips` unless `tabs` is asked for. */
  readonly filters: CatalogFilterVariant;
  /** `?layout=` — the entry presentation; `flat` unless `cards` is asked for. */
  readonly layout: CatalogLayout;
  /** `?tier=` — the tabs variant's one tier; `DEFAULT_TAB_TIER` when absent. */
  readonly tier: CatalogTierSlug;
  /**
   * `?tiers=` — the chips variant's selected tiers, comma-separated, in
   * `CATALOG_TIERS` order. Empty means no filter: every tier shows.
   */
  readonly tiers: readonly CatalogTierSlug[];
}

/** The tier with this graph name, when the catalog shows it. */
export const findCatalogTier = (
  name: string | null | undefined,
): CatalogTier | undefined => CATALOG_TIERS.find((tier) => tier.name === name);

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
    layout: record.layout === "cards" ? "cards" : "flat",
    tier:
      CATALOG_TIERS.find((entry) => entry.slug === record.tier)?.slug ??
      DEFAULT_TAB_TIER,
    tiers: CATALOG_TIERS.filter((entry) => listed.includes(entry.slug)).map(
      (entry) => entry.slug,
    ),
  };
};

/** `?tiers=` for a selection; `null` (no param) when nothing is selected. */
export const formatCatalogTiers = (
  tiers: Iterable<CatalogTierSlug>,
): string | null => {
  const chosen = new Set(tiers);
  const value = CATALOG_TIERS.filter((tier) => chosen.has(tier.slug))
    .map((tier) => tier.slug)
    .join(",");
  return value === "" ? null : value;
};

/**
 * The chips' transitions. No selection shows every tier; clicking a chip
 * then isolates its tier. Later clicks add or remove tiers, and removing the
 * last one returns to no selection. Invert swaps the selected and unselected
 * tiers; inverting all five also returns to no selection.
 */
export const toggleCatalogTier = (
  selected: readonly CatalogTierSlug[],
  slug: CatalogTierSlug,
): CatalogTierSlug[] =>
  selected.includes(slug)
    ? selected.filter((entry) => entry !== slug)
    : [...selected, slug];

export const invertCatalogTiers = (
  selected: readonly CatalogTierSlug[],
): CatalogTierSlug[] =>
  CATALOG_TIERS.map((tier) => tier.slug).filter(
    (slug) => !selected.includes(slug),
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
