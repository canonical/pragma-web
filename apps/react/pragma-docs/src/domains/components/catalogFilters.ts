/**
 * The catalog's tier filter contract: which tiers the catalog shows, in what
 * order, and the search params that carry the filter state through the URL
 * (read the same way on the server and on the client, so the first client
 * render matches the server's markup). Server-safe: no React, no CSS.
 */

import type { StandardSchemaV1 } from "@canonical/router-core";

/**
 * The tiers the catalog shows, in display order. Matched on the graph's tier
 * `name`; a component in any other tier (Apps/LXD, Apps/Launchpad, …) or
 * with no tier is left out of the catalog. `slug` is the tier's URL value.
 */
export const CATALOG_TIERS = [
  { name: "Global", slug: "global" },
  { name: "Apps", slug: "apps" },
  { name: "Global/DataViews", slug: "global-dataviews" },
  { name: "Sites", slug: "sites" },
  {
    name: "Sites/WebComponentsPrototype",
    slug: "sites-webcomponentsprototype",
  },
] as const;

export type CatalogTier = (typeof CATALOG_TIERS)[number];
export type CatalogTierName = CatalogTier["name"];
export type CatalogTierSlug = CatalogTier["slug"];

/** The two filter treatments under review: multi-select chips, or tabs. */
export const CATALOG_FILTER_VARIANTS = ["chips", "tabs"] as const;
export type CatalogFilterVariant = (typeof CATALOG_FILTER_VARIANTS)[number];

/** The catalog's search params, normalised: unknown values fall back. */
export interface CatalogSearch {
  /** `?filters=` — the filter treatment; `chips` unless `tabs` is asked for. */
  readonly filters: CatalogFilterVariant;
  /** `?tier=` — the tabs variant's selected tier; absent means "All". */
  readonly tier?: CatalogTierSlug;
}

/** The tier with this graph name, when the catalog shows it. */
export const findCatalogTier = (
  name: string | null | undefined,
): CatalogTier | undefined => CATALOG_TIERS.find((tier) => tier.name === name);

/**
 * Normalise raw search values: a missing or unknown `filters` reads as
 * `chips`, and a missing or unknown `tier` reads as no tier ("All"). Never
 * rejects, so a stale or hand-edited URL still renders the catalog.
 */
export const parseCatalogSearch = (
  record: Readonly<Record<string, unknown>>,
): CatalogSearch => {
  const filters: CatalogFilterVariant =
    record.filters === "tabs" ? "tabs" : "chips";
  const tier = CATALOG_TIERS.find((entry) => entry.slug === record.tier)?.slug;
  return tier ? { filters, tier } : { filters };
};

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
