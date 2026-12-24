<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import { IconButton } from "../IconButton/index.js";
  import type { DropdownMenuEntry, DropdownMenuItem } from "./types.js";
  import "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Menu/styles.css";
  import "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/MenuItem/styles.css";
  import "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Panel/styles.css";

  const {
    items,
    onselect,
    label,
    icon,
    class: className,
    "aria-labelledby": labelledby,
  }: {
    /** The items and separators, in order. */
    items: readonly DropdownMenuEntry[];
    /** Called with the chosen item, before the menu closes. */
    onselect: (item: DropdownMenuItem) => void;
    /** The open menu's accessible name. */
    label: string;
    /** The name of the button's icon. */
    icon: string;
    /** Classes of the button. */
    class?: ClassValue | undefined;
    /** The ids of what names the button. */
    "aria-labelledby": string;
  } = $props();

  const uid = $props.id();
  const triggerId = `${uid}-trigger`;
  const panelId = `${uid}-panel`;
  // An anchor name is a dashed identifier, which a generated id need not be.
  const anchorName = `--${panelId.replace(/[^\w-]/g, "_")}`;

  let panelRef = $state<HTMLDivElement>();
  let isOpen = $state(false);
  let isMounted = $state(false);
  /** The place, among the entries, of the item Tab would reach. */
  let current = $state(-1);
  /** Where focus starts as the menu opens: on its first item, or its last. */
  let startsAt: "first" | "last" = "first";
  /** Whether focus was in the menu as it began to close. */
  let hadFocus = false;

  const isItem = (entry: DropdownMenuEntry): entry is DropdownMenuItem =>
    !("type" in entry);
  /** The places of the items that can be chosen, in order. */
  const enabled = $derived(
    items.flatMap((entry, at) =>
      isItem(entry) && entry.disabled !== true ? [at] : [],
    ),
  );

  /**
   * The document or shadow root the menu is drawn in; null once the menu has
   * left the page, as it does with a column that is hidden from it.
   */
  const readTree = (node: Node): Document | ShadowRoot | null => {
    const tree = node.getRootNode();
    return tree instanceof Document || tree instanceof ShadowRoot ? tree : null;
  };

  const hide = (): void => {
    if (panelRef?.matches(":popover-open")) panelRef.hidePopover();
  };

  /** Move the roving stop to an item, and focus with it. */
  const moveTo = (at: number | undefined): void => {
    if (at === undefined) return;
    current = at;
    panelRef
      ?.querySelectorAll<HTMLElement>(":scope > .ds > *")
      .item(at)
      ?.focus();
  };

  /** The enabled item a number of places on, round the ends. */
  const step = (offset: 1 | -1): number | undefined => {
    const place = enabled.indexOf(current);
    return enabled.at((place + offset + enabled.length) % enabled.length);
  };

  // Says that the button now opens a menu: before scripts run it only shows
  // a popover, and the server's drawing says nothing of a menu. It runs once,
  // after the first drawing.
  $effect(() => {
    isMounted = true;
  });

  /** Focus the item the menu opens on, once the open menu is drawn. */
  const focusStartingItem = (menu: HTMLElement): void => {
    const at = startsAt === "last" ? enabled.at(-1) : enabled.at(0);
    if (at === undefined) menu.focus();
    else moveTo(at);
  };

  const handleTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const last = event.key === "ArrowUp";
    if (isOpen) {
      moveTo(last ? enabled.at(-1) : enabled.at(0));
      return;
    }
    startsAt = last ? "last" : "first";
    panelRef?.showPopover();
  };

  const handleBeforeToggle = (
    event: ToggleEvent & { currentTarget: HTMLElement },
  ): void => {
    if (event.newState !== "closed") return;
    const panel = event.currentTarget;
    hadFocus = panel.contains(readTree(panel)?.activeElement ?? null);
  };

  const handleToggle = (
    event: ToggleEvent & { currentTarget: HTMLElement },
  ): void => {
    isOpen = event.newState === "open";
    if (isOpen) return;
    startsAt = "first";
    current = -1;
    if (!hadFocus) return;
    hadFocus = false;
    readTree(event.currentTarget)?.getElementById(triggerId)?.focus();
  };

  const handleMenuKeydown = (event: KeyboardEvent): void => {
    // Escape is the popover's own: it closes it.
    if (event.key === "Escape") return;
    event.stopPropagation();
    if (event.key === "Tab") {
      event.preventDefault();
      hide();
      return;
    }
    const target =
      event.key === "ArrowDown"
        ? step(1)
        : event.key === "ArrowUp"
          ? step(-1)
          : event.key === "Home"
            ? enabled.at(0)
            : event.key === "End"
              ? enabled.at(-1)
              : undefined;
    if (target === undefined) return;
    event.preventDefault();
    moveTo(target);
  };

  const choose = (event: MouseEvent, item: DropdownMenuItem): void => {
    if (item.disabled === true) {
      event.preventDefault();
      return;
    }
    onselect(item);
    hide();
  };

  const handleItemKeydown = (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.click();
  };
</script>

<IconButton id={triggerId} type="button" importance="tertiary" {icon} class={className} aria-labelledby={labelledby} popovertarget={panelId} style="anchor-name: {anchorName}" aria-haspopup={isMounted ? "menu" : undefined} aria-expanded={isMounted ? isOpen : undefined} aria-controls={isMounted ? panelId : undefined} onkeydown={handleTriggerKeydown} /><div bind:this={panelRef} id={panelId} popover="auto" tabindex="-1" class="ds dropdown-button-panel surface" style="position-anchor: {anchorName}" onbeforetoggle={handleBeforeToggle} ontoggle={handleToggle}>{#if isOpen}<div class="ds dropdown-button-menu" role="menu" aria-orientation="vertical" aria-label={label} tabindex="-1" onkeydown={handleMenuKeydown} {@attach focusStartingItem}>{#each items as entry, at (entry.key)}{#if isItem(entry)}<div class={["ds dropdown-button-menu-item", { disabled: entry.disabled }]} role="menuitem" tabindex={at === current ? 0 : -1} aria-disabled={entry.disabled ? true : undefined} data-requires-script="" onclick={(event) => choose(event, entry)} onkeydown={handleItemKeydown} onfocus={() => { current = at; }} onmousemove={() => { if (entry.disabled !== true && current !== at) moveTo(at); }}><span class="label">{entry.label}</span></div>{:else}<hr class="separator" />{/if}{/each}</div>{:else}<div class="ds dropdown-button-menu" data-requires-script="">{#each items as entry (entry.key)}{#if isItem(entry)}<div class={["ds dropdown-button-menu-item", { disabled: entry.disabled }]} data-requires-script=""><span class="label">{entry.label}</span></div>{:else}<hr class="separator" data-requires-script="" />{/if}{/each}</div>{/if}</div>

<!-- @component
An icon button and the menu of actions it opens, following the menu button
pattern: the arrow keys, Home and End move between the items, Enter and Space
choose one, and Escape, Tab, a choice or a press outside close the menu. The
menu is a native popover, the very next element after its button, as the
shared sheets expect.
-->
