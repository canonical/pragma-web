import type { FocusEvent, ReactElement } from "react";
import { useLayoutEffect, useRef } from "react";
import { Suggestions } from "../Suggestions/index.js";
import { useSuggestions } from "./hooks/index.js";
import type { SuggestionsEngineProps } from "./types.js";

/**
 * QueryInput's suggestions, loaded after hydration in a chunk of their own,
 * downshift with them: it runs the combobox, draws the list, and hands the
 * combobox's state to QueryInput, whose entries read it. Until it loads, the
 * entry is a plain text input. An entry that already has focus as it loads
 * is taken over, as if focus had just arrived.
 */
export default function SuggestionsEngine({
  options,
  value,
  baseId,
  rootRef,
  entryRef,
  label,
  loading,
  emptyText,
  footer,
  disabled,
  onOptionSelect,
  onHighlightChange,
  onReady,
}: SuggestionsEngineProps): ReactElement {
  const suggestions = useSuggestions(options, value, true, baseId, rootRef, {
    loading,
    hasEmptyText: Boolean(emptyText),
    hasFooter: Boolean(footer),
    disabled,
    onOptionSelect,
    onHighlightChange,
  });

  // @note Impure: QueryInput hears each new state before paint.
  useLayoutEffect(() => onReady(suggestions), [onReady, suggestions]);
  // @note Impure: QueryInput forgets the combobox as the engine goes.
  useLayoutEffect(() => () => onReady(null), [onReady]);

  // The focus the entries had before the engine loaded.
  // @note Impure: reads the focused element.
  const takeOver = useRef(suggestions.getEntryProps);
  useLayoutEffect(() => {
    const focused = rootRef.current?.ownerDocument.activeElement;
    if (
      !(focused instanceof HTMLInputElement) ||
      !rootRef.current?.contains(focused)
    ) {
      return;
    }
    const entry = focused === entryRef.current ? "own" : "chip";
    takeOver.current(entry, {}).onFocus?.({
      currentTarget: focused,
    } as FocusEvent<HTMLInputElement>);
  }, [rootRef, entryRef]);

  return (
    <Suggestions
      isOpen={suggestions.isOpen}
      anchorName={suggestions.anchorName}
      footerId={suggestions.footerId}
      getMenuProps={suggestions.getMenuProps}
      getItemProps={suggestions.getItemProps}
      label={label}
      options={options}
      loading={loading}
      emptyText={emptyText}
      footer={footer}
    />
  );
}
