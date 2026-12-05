/**
 * The site's lenses, in the order the navigation, the command palette and
 * the search page list them, by the name of each lens's list route. Each
 * takes its label, icon and shortcut from that route's `meta.lens`.
 */
export const LENSES = [
  "home",
  "components",
  "definitions",
  "standards",
  "journeys",
  "guides",
] as const;
