// Ported from @canonical/react-ds-app SideNavigation

import type {
  NavRoot,
  SecondaryNavItem,
  SecondaryNavigation,
} from "./types.js";

/** Whether a secondary navigation holds a page at `url`. */
export const secondaryHolds = (
  secondary: SecondaryNavigation,
  url: string,
): boolean =>
  secondary.items.some((group) =>
    (group.items ?? []).some((item) => item.url === url),
  );

/** Every entry of `root` that opens a secondary navigation, in tree order. */
export const secondaryItems = (root?: NavRoot): SecondaryNavItem[] =>
  (root?.items ?? []).flatMap((group) =>
    (group.items ?? []).filter(
      (entry): entry is SecondaryNavItem => "secondary" in entry,
    ),
  );

/** The key of the entry whose secondary navigation holds a page at `url`. */
export const secondaryKeyFor = (
  root: NavRoot | undefined,
  url: string | undefined,
): string | undefined =>
  url === undefined
    ? undefined
    : secondaryItems(root).find((entry) => secondaryHolds(entry.secondary, url))
        ?.key;

/** The url of the first item in `root` that links to a page, in tree order. */
export const firstPageUrl = (root?: NavRoot): string | undefined => {
  for (const group of root?.items ?? []) {
    for (const entry of group.items ?? []) {
      if ("secondary" in entry) continue;
      const candidates = "items" in entry ? entry.items : [entry];
      const match = candidates.find((item) => item.url && !item.disabled);
      if (match?.url) return match.url;
    }
  }
  return undefined;
};
