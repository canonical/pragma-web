import type { PageVariant } from "#lib/ShellToolbar";

/**
 * The catalog's variants, for the toolbar's Version select: entry layout
 * (flat, cards) × filter treatment (chips, tabs). Switching keeps the
 * selection that still applies and drops the one that does not: chips use
 * `tiers`, tabs use `tier`, so each variant removes the other's param.
 * Layout and filters are written out, even for the defaults, so the URL
 * names the variant it shows. Server-safe: no React, no CSS.
 */
export const CATALOG_VARIANTS: readonly PageVariant[] = [
  {
    id: "flat-chips",
    label: "Flat · chips",
    search: { layout: "flat", filters: "chips", tier: null },
  },
  {
    id: "flat-tabs",
    label: "Flat · tabs",
    search: { layout: "flat", filters: "tabs", tiers: null },
  },
  {
    id: "cards-chips",
    label: "Cards · chips",
    search: { layout: "cards", filters: "chips", tier: null },
  },
  {
    id: "cards-tabs",
    label: "Cards · tabs",
    search: { layout: "cards", filters: "tabs", tiers: null },
  },
];
