/**
 * One way a page can be shown, offered in the toolbar's Version select. A
 * route declares its variants in `meta.variants`; a page with none shows no
 * Version select. Server-safe: no React, no CSS.
 */
export interface PageVariant {
  readonly id: string;
  readonly label: string;
  /**
   * The search params the variant owns. A string value is set when the
   * variant is selected, and identifies the variant in the current URL. A
   * `null` value removes that param on selection (one that does not apply to
   * this variant) and plays no part in identifying it.
   */
  readonly search: Readonly<Record<string, string | null>>;
}

/**
 * The variant the page's current search shows. `search` is the route's
 * normalised search, so a param the URL omits already reads as its default.
 * The first variant answers when none matches.
 */
export function selectVariant(
  variants: readonly PageVariant[],
  search: Readonly<Record<string, unknown>> | undefined,
): PageVariant | undefined {
  return (
    variants.find((variant) =>
      Object.entries(variant.search).every(
        ([key, value]) => value === null || String(search?.[key]) === value,
      ),
    ) ?? variants[0]
  );
}
