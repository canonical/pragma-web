import {
  type UseComboboxState,
  type UseComboboxStateChangeOptions,
  useCombobox,
} from "downshift";
import type { FocusEvent, KeyboardEvent } from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { QueryEntryInputProps } from "../../../../../common/QueryEntry/index.js";
import type { EntryKind, QueryInputOption } from "../../types.js";
import type { UseSuggestionsProps, UseSuggestionsResult } from "./types.js";

const { stateChangeTypes } = useCombobox;

/**
 * Whether an option cannot be chosen: disabled, already held, or gone, as
 * downshift can ask of a highlight the options have dropped.
 */
const isOptionDisabled = (option: QueryInputOption | undefined): boolean =>
  option === undefined || Boolean(option.disabled || option.current);

/**
 * An option's text for downshift, which also asks for the text of no option,
 * as after a second choice, since the selection is held empty.
 */
const readOptionLabel = (option: QueryInputOption | null): string =>
  option ? option.label : "";

/** The actions that open the list again: typing, Down and a new focus. */
const OPENING: ReadonlySet<string> = new Set([
  stateChangeTypes.InputChange,
  stateChangeTypes.InputKeyDownArrowDown,
  stateChangeTypes.FunctionOpenMenu,
]);

/**
 * downshift's state as a query field keeps it. Its `isOpen` says only
 * whether Escape has dismissed the list: Escape dismisses it, typing, Down
 * and a new focus open it again, and nothing else, a click, a choice or
 * blur, changes it. Blur chooses nothing: in a query field focus moving
 * on ends nothing. Pure.
 */
const reduceState = (
  state: UseComboboxState<QueryInputOption>,
  { type, changes }: UseComboboxStateChangeOptions<QueryInputOption>,
): Partial<UseComboboxState<QueryInputOption>> => ({
  ...changes,
  isOpen:
    type === stateChangeTypes.InputKeyDownEscape
      ? false
      : OPENING.has(type) || state.isOpen,
  ...(type === stateChangeTypes.InputBlur && {
    selectedItem: state.selectedItem,
  }),
});

/**
 * Marks a key event as one downshift leaves to the host.
 *
 * @note Impure: writes downshift's flag onto the native event.
 */
const leaveToHost = (event: KeyboardEvent<HTMLInputElement>): void => {
  (
    event.nativeEvent as { preventDownshiftDefault?: boolean }
  ).preventDownshiftDefault = true;
};

/**
 * QueryInput's suggestions on downshift's `useCombobox`, shared by its own
 * entry and a chip's: downshift's input props go to whichever entry has
 * focus, and the other reads as a collapsed combobox. The list opens while an
 * entry has focus, there is something to show and Escape has not dismissed
 * it; Down reopens it, as does typing. Focus moving between the entries keeps
 * it open. Keys the combobox does not handle reach the entry's own handler,
 * which is the host's. The highlight and the dismissal live in downshift's
 * state, so a key meets the state the one before it left; the highlight
 * follows its option by id as the options change.
 *
 * @returns The list state, downshift's list getters and the entry merger,
 * one object while none of them changes.
 */
export default function useSuggestions(
  ...[
    options,
    value,
    isMounted,
    baseId,
    rootRef,
    {
      loading = false,
      hasEmptyText = false,
      hasFooter = false,
      disabled = false,
      onOptionSelect,
      onHighlightChange,
    } = {},
  ]: UseSuggestionsProps
): UseSuggestionsResult {
  const [focusedEntry, setFocusedEntry] = useState<EntryKind | null>(null);

  const hasContent = options.length > 0 || loading || hasEmptyText;
  // A field disabled with focus in it gets no blur in Firefox: disabled
  // alone closes the list.
  const hasFocus = focusedEntry !== null && !disabled;
  const listboxId = `${baseId}-listbox`;
  const footerId = `${baseId}-footer`;
  const anchorName = `--query-input-${baseId.replace(/[^\w-]/g, "")}`;
  const getItemId = useCallback(
    (index: number) =>
      `${baseId}-option-${encodeURIComponent(String(options.at(index)?.id))}`,
    [baseId, options],
  );

  const {
    isOpen: isUndismissed,
    highlightedIndex: listIndex,
    getInputProps,
    getMenuProps,
    getItemProps,
    openMenu,
    setHighlightedIndex,
  } = useCombobox<QueryInputOption>({
    items: options,
    itemToString: readOptionLabel,
    isItemDisabled: isOptionDisabled,
    initialIsOpen: true,
    inputValue: value,
    selectedItem: null,
    menuId: listboxId,
    inputId: `${baseId}-entry`,
    labelId: `${baseId}-label`,
    getItemId,
    stateReducer: reduceState,
    onStateChange: ({ selectedItem }) => {
      if (selectedItem && !disabled) onOptionSelect?.(selectedItem.id);
    },
  });

  const isOpen = isMounted && hasFocus && isUndismissed && hasContent;
  // The highlighted option's id as last drawn, and the options it was
  // among: as they change, the highlight follows its option by id.
  const tracked = useRef<{
    options: QueryInputOption[];
    id: string | undefined;
  }>({ options, id: undefined });
  const { options: trackedOptions, id: trackedId } = tracked.current;
  const followedIndex =
    trackedOptions !== options && trackedId !== undefined
      ? options.findIndex(
          (option) => option.id === trackedId && !isOptionDisabled(option),
        )
      : listIndex;
  const highlightedIndex =
    isOpen && followedIndex >= 0 && !isOptionDisabled(options.at(followedIndex))
      ? followedIndex
      : -1;
  // downshift's highlight follows too, before paint.
  // @note Impure: moves downshift's highlight.
  useLayoutEffect(() => {
    tracked.current = {
      options,
      id: followedIndex >= 0 ? options.at(followedIndex)?.id : undefined,
    };
    if (followedIndex !== listIndex) setHighlightedIndex(followedIndex);
  });

  // downshift checks, once on mount, that its getters were called. No entry
  // takes its input props until one has focus, and before scripts run there
  // is no listbox, so both are registered here without an element.
  if (focusedEntry === null) {
    getInputProps({}, { suppressRefError: true });
  }
  if (!isMounted) getMenuProps({}, { suppressRefError: true });

  /**
   * Ends the entries' focus when focus lands on something else in the
   * field. A chip's Entry can unmount with focus in it, and no blur fires
   * then in Firefox, so the list would stay open, cut off from focus.
   * The highlight ends with it; the next focus ends a dismissal.
   *
   * @note Impure: ends the focus and downshift's highlight.
   */
  const endFocus = useCallback((): void => {
    setFocusedEntry(null);
    setHighlightedIndex(-1);
  }, [setHighlightedIndex]);
  // The focused entry's element, which can unmount without a blur. A field
  // disabled with focus in it gets no blur in Firefox either, so being
  // disabled ends focus too: enabled again, nothing in it has focus.
  const focusedElement = useRef<HTMLInputElement | null>(null);
  useLayoutEffect(() => {
    if (
      focusedEntry !== null &&
      (disabled || !focusedElement.current?.isConnected)
    ) {
      endFocus();
    }
  });

  // The host hears the highlighted option, which Tab and blur commit.
  const highlighted =
    highlightedIndex >= 0 ? options.at(highlightedIndex)?.id : undefined;
  const reportedHighlight = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (reportedHighlight.current === highlighted) return;
    reportedHighlight.current = highlighted;
    onHighlightChange?.(highlighted);
  }, [highlighted, onHighlightChange]);

  return useMemo((): UseSuggestionsResult => {
    const isElsewhereInRoot = (element: Element): boolean =>
      rootRef.current?.contains(element) === true &&
      element.getAttribute("role") !== "combobox";

    /** Whether the combobox handles a key; the rest go to the host. */
    const isComboboxKey = (key: string): boolean => {
      if (key === "ArrowDown") return hasContent;
      if (key === "Enter") return isOpen && highlightedIndex !== -1;
      return (
        ["ArrowUp", "Escape", "PageUp", "PageDown"].includes(key) && isOpen
      );
    };

    const getEntryProps = (
      entry: EntryKind,
      props: QueryEntryInputProps,
    ): QueryEntryInputProps => {
      const handleFocus = (event: FocusEvent<HTMLInputElement>): void => {
        props.onFocus?.(event);
        // A dismissal lasts only while the same entry keeps focus.
        if (focusedEntry !== entry) openMenu();
        focusedElement.current = event.currentTarget;
        // downshift's own input is the entry focus reached, at once: the
        // entry renders its props after this hook's host, and the list
        // opening must not move focus back to the entry that had it.
        // downshift's types leave out the ref its getter answers.
        const own: object = getInputProps({}, { suppressRefError: true });
        Reflect.apply(Reflect.get(own, "ref"), undefined, [
          event.currentTarget,
        ]);
        setFocusedEntry(entry);
      };
      const handleBlur = (event: FocusEvent<HTMLInputElement>): void => {
        props.onBlur?.(event);
        const next = event.relatedTarget;
        // Moving to the other entry keeps the list: its focus takes it over.
        const isOtherEntry =
          next instanceof HTMLElement &&
          rootRef.current?.contains(next) === true &&
          next.getAttribute("role") === "combobox";
        if (isOtherEntry) return;
        endFocus();
      };

      if (focusedEntry !== entry) {
        return {
          ...props,
          role: "combobox",
          autoComplete: "off",
          "aria-autocomplete": "list",
          "aria-expanded": false,
          onFocus: handleFocus,
          onBlur: handleBlur,
        };
      }

      const { onKeyDown, ...rest } = props;
      // The entry's native props are downshift's input options.
      const inputOptions = {
        ...rest,
        "aria-describedby":
          [props["aria-describedby"], isOpen && hasFooter && footerId]
            .filter(Boolean)
            .join(" ") || undefined,
        style: { ...props.style, anchorName },
        onFocus: handleFocus,
        onBlur: handleBlur,
        onKeyDown: (event) => {
          if (isComboboxKey(event.key)) return;
          leaveToHost(event);
          onKeyDown?.(event);
        },
      } as Parameters<typeof getInputProps>[0];
      const inputProps = getInputProps(inputOptions);
      // downshift's list may be undismissed with nothing to show: the
      // entry says what shows, and controls the list only while it does.
      return isOpen
        ? {
            ...inputProps,
            "aria-activedescendant":
              highlightedIndex >= 0 ? getItemId(highlightedIndex) : "",
          }
        : {
            ...inputProps,
            "aria-expanded": false,
            "aria-activedescendant": "",
            "aria-controls": undefined,
          };
    };

    return {
      isOpen,
      hasFocus,
      focusedEntry,
      highlightedIndex,
      footerId,
      anchorName,
      getMenuProps,
      getItemProps,
      getEntryProps,
      // @note Impure: reads the element that took focus.
      closeOnFocusElsewhere: (event) => {
        if (
          focusedEntry !== null &&
          isElsewhereInRoot(event.target as Element)
        ) {
          endFocus();
        }
      },
    };
  }, [
    isOpen,
    hasFocus,
    focusedEntry,
    highlightedIndex,
    hasContent,
    hasFooter,
    footerId,
    anchorName,
    rootRef,
    getInputProps,
    getMenuProps,
    getItemProps,
    getItemId,
    openMenu,
    endFocus,
  ]);
}
