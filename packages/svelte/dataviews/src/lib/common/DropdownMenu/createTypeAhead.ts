import {
  annotateTree,
  createNavigationReducer,
  NavigationActionType,
  prepareIndex,
} from "@canonical/ds-utils";

/** An entry of a menu, as a letter typed in it finds one. */
export type TypeAheadEntry = {
  readonly key: string;
  /** The words a letter is looked for in. */
  readonly label?: string;
  readonly disabled?: boolean;
  /** Whether it is no item at all, but a line between two. */
  readonly presentational?: boolean;
};

/** How long the letters typed so far are kept, in milliseconds. */
const KEPT_MS = 700;

/**
 * Find a menu's items by the letters typed in it, by the design system's own
 * rules: the first enabled item whose words begin with them, or, as one
 * letter is repeated, the next that begins with it, round the end.
 *
 * @returns The search of one menu: `type` takes a letter with the menu's
 * entries and the place of the current one, and answers with the place it
 * leads to, or undefined; `forget` drops the letters typed.
 * @note Impure: keeps the letters typed, for a moment after each.
 */
export default function createTypeAhead(): {
  readonly type: (
    letter: string,
    entries: readonly TypeAheadEntry[],
    current: number,
  ) => number | undefined;
  readonly forget: () => void;
} {
  let typed = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const forget = (): void => {
    clearTimeout(timer);
    typed = "";
  };
  return {
    type: (letter, entries, current) => {
      const root = annotateTree({
        key: "menu",
        label: "",
        items: entries.map((entry) => ({ ...entry })),
      });
      const search = createNavigationReducer(prepareIndex(root), {
        rootItem: root,
        orientation: "vertical",
        wrap: true,
      });
      const items = root.items ?? [];
      const { keysSoFar, highlightedItems } = search(
        {
          selectedItems: [],
          highlightedItems: items.filter((_, at) => at === current),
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
      const found = items.indexOf(highlightedItems.at(-1) ?? root);
      return found === -1 ? undefined : found;
    },
    forget,
  };
}
