/** The chips' transitions and `?tiers=` round trip, without a render. */

import { describe, expect, it } from "vitest";
import {
  CATALOG_TIERS,
  findCatalogTier,
  formatCatalogTiers,
  invertCatalogTiers,
  parseCatalogSearch,
  pressedCatalogTiers,
  toggleCatalogTier,
} from "./catalogFilters.js";

const [global, apps, dataViews, sites] = CATALOG_TIERS.map((tier) => tier.slug);
const everything = [global, apps, dataViews, sites];

describe("catalog tier chips", () => {
  it("treats no selection, or every tier, as all on with no param", () => {
    expect(pressedCatalogTiers([])).toEqual(everything);
    expect(formatCatalogTiers([])).toBeNull();
    expect(formatCatalogTiers(everything)).toBeNull();
    expect(parseCatalogSearch({ tiers: everything.join(",") }).tiers).toEqual(
      [],
    );
    expect(parseCatalogSearch({}).tiers).toEqual([]);
  });

  it("matches both graph names to Sites and ignores the retired slug", () => {
    expect(findCatalogTier("Sites")?.slug).toBe(sites);
    expect(findCatalogTier("Sites/WebComponentsPrototype")?.slug).toBe(sites);
    expect(findCatalogTier("Apps/LXD")).toBeUndefined();
    expect(
      parseCatalogSearch({ tiers: "apps,sites-webcomponentsprototype" }).tiers,
    ).toEqual([apps]);
    expect(
      parseCatalogSearch({ tiers: "sites-webcomponentsprototype" }).tiers,
    ).toEqual([]);
  });

  it("isolates from all on, then adds and removes", () => {
    expect(toggleCatalogTier([], apps)).toEqual([apps]);
    expect(toggleCatalogTier([apps], sites)).toEqual([apps, sites]);
    expect(toggleCatalogTier([apps, sites], apps)).toEqual([sites]);
  });

  it("returns to all on when the last chip goes off or on", () => {
    expect(toggleCatalogTier([sites], sites)).toEqual([]);
    expect(toggleCatalogTier([global, apps, dataViews], sites)).toEqual([]);
  });

  it("inverts a narrowed selection", () => {
    expect(invertCatalogTiers([apps])).toEqual([global, dataViews, sites]);
    expect(formatCatalogTiers(invertCatalogTiers([sites, global]))).toBe(
      [apps, dataViews].join(","),
    );
    expect(invertCatalogTiers([])).toEqual([]);
  });
});

describe("catalog layout", () => {
  it("defaults to thumbnails and reads flat as its alias", () => {
    expect(parseCatalogSearch({}).layout).toBe("thumbnails");
    expect(parseCatalogSearch({ layout: "flat" }).layout).toBe("thumbnails");
    expect(parseCatalogSearch({ layout: "list" }).layout).toBe("list");
    expect(parseCatalogSearch({ layout: "cards" }).layout).toBe("cards");
    expect(parseCatalogSearch({ layout: "nonsense" }).layout).toBe(
      "thumbnails",
    );
  });
});
