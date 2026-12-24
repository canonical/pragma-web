<script lang="ts">
  import { Spinner } from "../../../../common/Spinner/index.js";
  import type { QueryInputOption } from "../../types.js";
  import "@canonical/styles-dataviews/component/QueryInput/common/Suggestions/styles.css";

  const {
    isOpen,
    anchorName,
    footerId,
    listboxId,
    readOptionId,
    label,
    options,
    highlighted,
    onoptionselect,
    onhighlightchange,
    loading,
    emptyText,
    footer,
  }: {
    /** Whether the popover shows. */
    isOpen: boolean;
    /** The CSS anchor name the entry that holds the stop carries. */
    anchorName: string;
    footerId: string;
    listboxId: string;
    /** The element id of an option, from the option's own. */
    readOptionId: (id: string) => string;
    /** The listbox's accessible name. */
    label: string;
    options: readonly QueryInputOption[];
    highlighted: string | undefined;
    onoptionselect: ((optionId: string) => void) | undefined;
    onhighlightchange: ((optionId: string | undefined) => void) | undefined;
    loading: boolean;
    emptyText: string | undefined;
    footer: string | undefined;
  } = $props();

  let popoverRef = $state<HTMLDivElement>();
  let listRef = $state<HTMLDivElement>();
  /** Whether the pointer highlighted the option, which is in view then. */
  let isPointed = false;

  /** An option shown but never chosen: disabled, or held already. */
  const isUnavailable = (option: QueryInputOption): boolean =>
    Boolean(option.disabled || option.current);

  /** Whether the browser places the popover through CSS anchor positioning. */
  const supportsAnchors = (): boolean =>
    globalThis.CSS?.supports?.("anchor-name: --a") ?? false;

  /**
   * Place the popover under the focused entry, for browsers without CSS
   * anchor positioning, where the stylesheet cannot: above it when there is
   * no room below, and inside the viewport's inline edges.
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

  // Shows and hides the popover as the host opens and closes the list, and
  // places it again whenever what it lists changes, since the focused entry
  // moves and the field wraps with it.
  $effect(() => {
    const popover = popoverRef;
    if (popover === undefined) return;
    void options;
    void highlighted;
    if (popover.matches(":popover-open") !== isOpen) {
      if (isOpen) popover.showPopover();
      else popover.hidePopover();
    }
    if (isOpen) placeUnderFocus(popover);
  });
  // While open without anchor positioning, the popover also follows a scroll
  // or a resize of the window, which move the entry it hangs under.
  $effect(() => {
    const popover = popoverRef;
    if (popover === undefined || !isOpen || supportsAnchors()) return;
    const follow = (): void => placeUnderFocus(popover);
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  });
  // Brings the option the keys highlight into view, scrolling the list
  // alone, each time another is highlighted. One the pointer highlighted is
  // in view already.
  $effect(() => {
    const list = listRef;
    const wasPointed = isPointed;
    isPointed = false;
    if (highlighted === undefined || list === undefined || wasPointed) return;
    const option = list.querySelector('[aria-selected="true"]');
    if (option === null) return;
    const box = option.getBoundingClientRect();
    const view = list.getBoundingClientRect();
    list.scrollTop +=
      Math.min(box.top - view.top, 0) + Math.max(box.bottom - view.bottom, 0);
  });
</script>

<!-- A press anywhere in the list keeps focus on the entry, as a press on an option does. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div bind:this={popoverRef} popover="manual" class="ds query-input-suggestions surface" style="position-anchor: {anchorName}" onmousedown={(event) => event.preventDefault()}>
  <!-- The entry that controls the list keeps focus: the list takes none. -->
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div bind:this={listRef} id={listboxId} role="listbox" aria-label={label} onmouseleave={() => onhighlightchange?.(undefined)}>{#each options as option, index (option.id)}
      <!-- The entry that controls the list keeps focus and takes its keys. -->
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
      <div id={readOptionId(option.id)} role="option" class="option" aria-label={[option.name ?? option.label, option.hint].filter(Boolean).join(", ")} aria-selected={option.id === highlighted} aria-disabled={isUnavailable(option)} data-current={option.current ? "" : undefined} aria-current={option.current ? "true" : undefined} data-group-start={index > 0 && option.group !== options.at(index - 1)?.group ? "" : undefined} onmousemove={() => { if (option.id === highlighted) return; isPointed = true; onhighlightchange?.(isUnavailable(option) ? undefined : option.id); }} onclick={() => { if (!isUnavailable(option)) onoptionselect?.(option.id); }}><span class="option-label">{option.label}</span>{#if option.hint}<span class="option-hint">{option.hint}</span>{/if}</div>{/each}</div>{#if loading}<span class="loading" aria-hidden="true"><Spinner /></span>{/if}{#if !loading && options.length === 0 && emptyText}<span class="empty" aria-hidden="true">{emptyText}</span>{/if}{#if footer}<span id={footerId} class="footer">{footer}</span>{/if}</div>

<!-- @component
The query input's suggestions: a manual popover anchored to the focused
entry, one surface above its host's. It holds the listbox of options only;
the spinner and the empty text sit beside it, hidden from assistive
technology, which the input's status region tells instead. An option's hint is
part of its name, after a comma, and its `name`, when given, replaces its
label.
-->
