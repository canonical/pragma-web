import {
  annotateTree,
  createNavigationReducer,
  getItemId,
  NavigationActionType,
} from "@canonical/ds-utils";
import type { MenuEntry } from "./types.js";

/** How long the letters typed are kept after the last of them, in milliseconds. */
const KEPT_MS = 700;

/** The search for a menu's items by the letters typed in it. */
type TypeAhead = {
  /**
   * Type one more letter.
   *
   * @param letter - The letter, as the key says it.
   * @param entries - The menu's entries, in the order drawn.
   * @param current - The key of the item that has the focus.
   * @returns The key of the item found; undefined where none is.
   */
  readonly type: (
    letter: string,
    entries: readonly MenuEntry[],
    current: string | null,
  ) => string | undefined;
  /** Drop the letters typed so far. */
  readonly forget: () => void;
};

/**
 * Find a menu's items by the letters typed in it, by the design system's own
 * rules: the first enabled item whose words begin with them, or, as one
 * letter is repeated, the next that begins with it, round the end.
 *
 * @returns The search, with no letter typed yet.
 * @note Impure: keeps the letters typed, for a moment after each.
 */
export default function createTypeAhead(): TypeAhead {
  let typed = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const forget = (): void => {
    clearTimeout(timer);
    typed = "";
  };
  return {
    type(letter, entries, current) {
      const root = annotateTree({
        key: "menu",
        label: "",
        items: entries.map((entry) =>
          entry.kind === "item"
            ? {
                key: entry.key,
                label: entry.words ?? "",
                disabled: entry.disabled,
              }
            : { key: entry.key, label: "", presentational: true },
        ),
      });
      const items = root.items ?? [];
      // By hand: the design system's own index reads `process`, which only a
      // bundler gives a page.
      const index = Object.fromEntries(
        [root, ...items].map((item) => [getItemId(item), item]),
      );
      const search = createNavigationReducer(index, {
        rootItem: root,
        orientation: "vertical",
        wrap: true,
      });
      const { keysSoFar, highlightedItems } = search(
        {
          selectedItems: [],
          highlightedItems: items.filter(({ key }) => key === current),
          currentDepth: 1,
          isOpen: true,
          inputValue: "",
          keysSoFar: typed,
        },
        { type: NavigationActionType.TYPE_AHEAD, inputValue: letter },
      );
      forget();
      typed = keysSoFar;
      timer = setTimeout(forget, KEPT_MS);
      const found = highlightedItems.at(-1)?.key;
      return found === current ? undefined : found;
    },
    forget,
  };
}
