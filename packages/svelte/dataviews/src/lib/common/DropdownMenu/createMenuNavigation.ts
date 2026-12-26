import {
  annotateTree,
  createNavigationReducer,
  NavigationActionType,
  prepareIndex,
} from "@canonical/ds-utils";

/** An entry of a menu, as a key pressed in it finds one. */
export type NavigationEntry = {
  readonly key: string;
  /** The words a letter is looked for in. */
  readonly label?: string;
  readonly disabled?: boolean;
  /** Whether it is no item at all, but a line between two. */
  readonly presentational?: boolean;
};

/** How long the letters typed so far are kept, in milliseconds. */
const KEPT_MS = 700;

/** What each key that moves by a page asks for. */
const PAGE_ACTIONS = {
  PageUp: { type: NavigationActionType.PAGE_UP },
  PageDown: { type: NavigationActionType.PAGE_DOWN },
} as const;

/**
 * Find a menu's items by the design system's own rules: by the letters typed
 * in it, the first enabled item whose words begin with them, or, as one
 * letter is repeated, the next that begins with it, round the end; and by a
 * page, the enabled item a page of entries on, round the ends too.
 *
 * @returns The navigation of one menu: `type` takes a letter and `page` a key
 * that moves by a page, each with the menu's entries and the place of the
 * current one, and answers with the place it leads to, or undefined; `forget`
 * drops the letters typed.
 * @note Impure: keeps the letters typed, for a moment after each.
 */
export default function createMenuNavigation(): {
  readonly type: (
    letter: string,
    entries: readonly NavigationEntry[],
    current: number,
  ) => number | undefined;
  readonly page: (
    key: keyof typeof PAGE_ACTIONS,
    entries: readonly NavigationEntry[],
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
  /** Where an action leads from the current entry, and the letters then kept. */
  const navigate = (
    action: {
      readonly type: NavigationActionType;
      readonly inputValue?: string;
    },
    entries: readonly NavigationEntry[],
    current: number,
  ): { readonly place: number | undefined; readonly keysSoFar: string } => {
    const root = annotateTree({
      key: "menu",
      label: "",
      items: entries.map((entry) => ({ ...entry })),
    });
    const reduce = createNavigationReducer(prepareIndex(root), {
      rootItem: root,
      orientation: "vertical",
      wrap: true,
    });
    const items = root.items ?? [];
    const { keysSoFar, highlightedItems } = reduce(
      {
        selectedItems: [],
        highlightedItems: items.filter((_, at) => at === current),
        currentDepth: 1,
        isOpen: true,
        inputValue: "",
        keysSoFar: typed,
      },
      action,
    );
    const found = items.indexOf(highlightedItems.at(-1) ?? root);
    return { place: found === -1 ? undefined : found, keysSoFar };
  };
  return {
    type: (letter, entries, current) => {
      const { place, keysSoFar } = navigate(
        { type: NavigationActionType.TYPE_AHEAD, inputValue: letter },
        entries,
        current,
      );
      forget();
      typed = keysSoFar;
      timer = setTimeout(forget, KEPT_MS);
      return place;
    },
    page: (key, entries, current) =>
      navigate(PAGE_ACTIONS[key], entries, current).place,
    forget,
  };
}
