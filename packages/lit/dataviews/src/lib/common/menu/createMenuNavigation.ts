import {
  annotateTree,
  createNavigationReducer,
  getItemId,
  NavigationActionType,
} from "@canonical/ds-utils";
import type { MenuEntry } from "./types.js";

/** How long the letters typed are kept after the last of them, in milliseconds. */
const KEPT_MS = 700;

/** The keys that move by ten entries, and the move each makes. */
const JUMPS = {
  PageDown: NavigationActionType.PAGE_DOWN,
  PageUp: NavigationActionType.PAGE_UP,
} as const;

/** The moves of a menu the design system's own rules make. */
type MenuNavigation = {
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
  /**
   * Move by ten entries, separators and disabled items counted, then on to
   * the nearest item that takes the focus, round either end. The letters
   * typed so far are kept.
   *
   * @param key - The key pressed.
   * @param entries - The menu's entries, in the order drawn.
   * @param current - The key of the item that has the focus.
   * @returns The key of the item moved to; undefined where that is the same.
   */
  readonly jump: (
    key: keyof typeof JUMPS,
    entries: readonly MenuEntry[],
    current: string | null,
  ) => string | undefined;
  /** Drop the letters typed so far. */
  readonly forget: () => void;
};

/**
 * Move in a menu by the design system's own rules, as its menus do in every
 * framework: by the letters typed, to the first enabled item whose words
 * begin with them, or, as one letter is repeated, to the next that begins
 * with it, round the end; and by ten entries.
 *
 * @returns The moves, with no letter typed yet.
 * @note Impure: keeps the letters typed, for a moment after each.
 */
export default function createMenuNavigation(): MenuNavigation {
  let typed = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const forget = (): void => {
    clearTimeout(timer);
    typed = "";
  };
  /** Where one move leads from an item, and the letters that then stand. */
  const move = (
    entries: readonly MenuEntry[],
    current: string | null,
    action: {
      readonly type: NavigationActionType;
      readonly inputValue?: string;
    },
  ): { readonly found: string | undefined; readonly letters: string } => {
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
    const reduce = createNavigationReducer(index, {
      rootItem: root,
      orientation: "vertical",
      wrap: true,
    });
    const { keysSoFar, highlightedItems } = reduce(
      {
        selectedItems: [],
        highlightedItems: items.filter(({ key }) => key === current),
        currentDepth: 1,
        isOpen: true,
        inputValue: "",
        keysSoFar: typed,
      },
      action,
    );
    const found = highlightedItems.at(-1)?.key;
    return {
      found: found === current ? undefined : found,
      letters: keysSoFar,
    };
  };
  return {
    type(letter, entries, current) {
      const { found, letters } = move(entries, current, {
        type: NavigationActionType.TYPE_AHEAD,
        inputValue: letter,
      });
      forget();
      typed = letters;
      timer = setTimeout(forget, KEPT_MS);
      return found;
    },
    jump: (key, entries, current) =>
      move(entries, current, { type: JUMPS[key] }).found,
    forget,
  };
}
