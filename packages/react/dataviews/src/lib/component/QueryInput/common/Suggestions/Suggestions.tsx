import { Spinner } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import { useEffect, useRef } from "react";
import type { SuggestionsProps } from "./types.js";
import "@canonical/styles-dataviews/component/QueryInput/common/Suggestions/styles.css";

const componentCssClassName = "ds query-input-suggestions";

/** Whether the browser places the popover through CSS anchor positioning. */
const supportsAnchors = (): boolean =>
  globalThis.CSS?.supports?.("anchor-name: --a") ?? false;

/**
 * Places the popover under the focused entry, for browsers without CSS
 * anchor positioning, where the stylesheet cannot: above it when there is
 * no room below, and inside the viewport's inline edges.
 *
 * @note Impure: reads the focused element's box and writes the popover's
 * inline position.
 */
const placeUnderFocus = (popover: HTMLElement): void => {
  if (supportsAnchors()) return;
  const anchor = document.activeElement;
  if (!(anchor instanceof HTMLElement)) return;
  const box = anchor.getBoundingClientRect();
  const height = popover.offsetHeight;
  const isRoomBelow = box.bottom + height <= window.innerHeight;
  const top = isRoomBelow || box.top < height ? box.bottom : box.top - height;
  const left = Math.max(
    0,
    Math.min(box.left, window.innerWidth - popover.offsetWidth),
  );
  // Physical, as the box is: in right-to-left text the inline start is the
  // right edge.
  popover.style.top = `${top}px`;
  popover.style.left = `${left}px`;
};

/**
 * QueryInput's suggestions: a manual popover anchored to the focused entry,
 * on the Surface layer above its host's. It holds the listbox of options
 * only; the spinner and the empty text sit beside it, hidden from
 * assistive technology, which the status region tells instead. An option's
 * hint is part of its name, after a comma, and its `name`, when given,
 * replaces its label.
 */
export default function Suggestions({
  isOpen,
  anchorName,
  footerId,
  listboxId,
  readOptionId,
  label,
  options,
  highlighted,
  onOptionSelect,
  onHighlightChange,
  loading,
  emptyText,
  footer,
}: SuggestionsProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const isShown = useRef(false);
  // Whether the pointer highlighted the option, which is in view then.
  const isPointed = useRef(false);

  // Shows and hides the popover, and, while it is open, places it again
  // after every render, as the focused entry moves or the field wraps.
  // @note Impure: drives the popover element.
  useEffect(() => {
    const popover = ref.current;
    /* v8 ignore next -- unreachable: the popover renders before its effects run */
    if (!popover) return;
    if (isShown.current !== isOpen) {
      isShown.current = isOpen;
      if (isOpen) popover.showPopover();
      else popover.hidePopover();
    }
    if (isOpen) placeUnderFocus(popover);
  });

  // While open without anchor positioning, it also follows a scroll or a
  // resize.
  // @note Impure: listens to the window.
  useEffect(() => {
    const popover = ref.current;
    /* v8 ignore next -- unreachable: the popover renders before its effects run */
    if (!popover) return;
    if (!isOpen || supportsAnchors()) return;
    const follow = (): void => placeUnderFocus(popover);
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [isOpen]);

  // The option the keys highlight comes into view, scrolling the list alone.
  // @note Impure: reads layout and scrolls the list.
  useEffect(() => {
    const list = listRef.current;
    const wasPointed = isPointed.current;
    isPointed.current = false;
    if (highlighted === undefined || list === null || wasPointed) return;
    const option = list.querySelector('[aria-selected="true"]');
    /* v8 ignore next -- unreachable: the option highlighted is listed */
    if (option === null) return;
    const box = option.getBoundingClientRect();
    const view = list.getBoundingClientRect();
    list.scrollTop +=
      Math.min(box.top - view.top, 0) + Math.max(box.bottom - view.bottom, 0);
  }, [highlighted]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a press anywhere in the list keeps focus on the entry, as a press on an option does
    <div
      ref={ref}
      popover="manual"
      onMouseDown={(event) => event.preventDefault()}
      className={[componentCssClassName, "surface"].join(" ")}
      style={{ positionAnchor: anchorName }}
    >
      <div
        ref={listRef}
        id={listboxId}
        role="listbox"
        aria-label={label}
        onMouseLeave={() => onHighlightChange?.(undefined)}
      >
        {options.map((option, index) => {
          const isGroupStart =
            index > 0 && option.group !== options.at(index - 1)?.group;
          const isUnavailable = Boolean(option.disabled || option.current);
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the entry that controls the list keeps focus and takes its keys
            // biome-ignore lint/a11y/useFocusableInteractive: the entry points at the option highlighted, which takes no focus
            <div
              key={option.id}
              id={readOptionId(option.id)}
              role="option"
              className="option"
              // One name, so no browser spaces the hint's comma apart.
              aria-label={[option.name ?? option.label, option.hint]
                .filter(Boolean)
                .join(", ")}
              aria-selected={option.id === highlighted}
              aria-disabled={isUnavailable}
              data-current={option.current || undefined}
              // The held option is named as such, not only shown bold.
              aria-current={option.current ? "true" : undefined}
              data-group-start={isGroupStart || undefined}
              onMouseMove={() => {
                if (option.id === highlighted) return;
                isPointed.current = true;
                onHighlightChange?.(isUnavailable ? undefined : option.id);
              }}
              onClick={() => {
                if (!isUnavailable) onOptionSelect?.(option.id);
              }}
            >
              <span className="option-label">{option.label}</span>
              {option.hint && (
                <span className="option-hint">{option.hint}</span>
              )}
            </div>
          );
        })}
      </div>
      {loading && (
        <span className="loading" aria-hidden="true">
          <Spinner />
        </span>
      )}
      {!loading && options.length === 0 && emptyText && (
        <span className="empty" aria-hidden="true">
          {emptyText}
        </span>
      )}
      {footer && (
        <span id={footerId} className="footer">
          {footer}
        </span>
      )}
    </div>
  );
}
