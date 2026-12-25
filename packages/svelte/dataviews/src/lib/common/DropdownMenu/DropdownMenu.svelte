<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { IconButton } from "../IconButton/index.js";
  import createMenuNavigation, {
    type NavigationEntry,
  } from "./createMenuNavigation.js";
  import type { DropdownMenuEntry, DropdownMenuItem } from "./types.js";
  import "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Menu/styles.css";
  import "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/MenuItem/styles.css";
  import "@canonical/styles-dataviews/common/DropdownButtonStandIn/common/Panel/styles.css";

  const {
    items,
    onselect,
    label,
    icon,
    content,
    id,
    style,
    onkeydown,
    ...rest
  }: Omit<
    HTMLButtonAttributes,
    | "children"
    | "type"
    | "popovertarget"
    | "popovertargetaction"
    | "aria-haspopup"
    | "aria-expanded"
    | "aria-controls"
    | "onselect"
  > & {
    /** The items and separators, in order. */
    items: readonly DropdownMenuEntry[];
    /** Called with the chosen item, before the menu closes. */
    onselect: (item: DropdownMenuItem) => void;
    /** The open menu's accessible name; its button names it by default. */
    label?: string | undefined;
    /** The name of the button's icon. */
    icon: string;
    /**
     * What an item says in place of its label, which still names it. Typing
     * a letter then finds no item: only words the menu writes are looked in.
     */
    content?: Snippet<[DropdownMenuItem]> | undefined;
  } = $props();

  const uid = $props.id();
  const triggerId = $derived(id ?? `${uid}-trigger`);
  const panelId = `${uid}-panel`;
  // An anchor name is a dashed identifier, which a generated id need not be.
  const anchorName = `--${panelId.replace(/[^\w-]/g, "_")}`;

  let panelRef = $state<HTMLDivElement>();
  let isOpen = $state(false);
  let isMounted = $state(false);
  /** The place, among the entries, of the item Tab would reach. */
  let current = $state(-1);
  /**
   * Where focus starts as the menu opens: on its first item, its last, the
   * one at a place among the entries, or nowhere new.
   */
  let startsAt: "first" | "last" | "kept" | number = "first";
  /** Whether focus was in the menu as it began to close. */
  let hadFocus = false;

  const isItem = (entry: DropdownMenuEntry): entry is DropdownMenuItem =>
    !("type" in entry);
  /** Whether an entry is a link before scripts run. */
  const isLink = (entry: DropdownMenuEntry): boolean =>
    isItem(entry) && entry.href !== undefined && entry.disabled !== true;
  // Before scripts run only a link does anything: a menu with none waits for
  // them, and so does a line that does not stand between two groups of links.
  const hasLink = $derived(items.some(isLink));
  const waitingSeparators = $derived.by(() => {
    const groups = [{ key: "", linked: false }];
    for (const entry of items) {
      if (!isItem(entry)) groups.push({ key: entry.key, linked: false });
      else if (isLink(entry))
        (groups.at(-1) ?? { linked: false }).linked = true;
    }
    return new Set(
      groups
        .slice(1)
        .filter((after, at) => !(groups.at(at)?.linked && after.linked))
        .map(({ key }) => key),
    );
  });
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

  const navigation = createMenuNavigation();
  /** The entries as a letter or a page finds them: a line is passed over. */
  const navigated = $derived(
    items.map((entry): NavigationEntry => {
      const { key } = entry;
      if (!isItem(entry)) return { key, presentational: true };
      const { label, disabled = false } = entry;
      return content === undefined
        ? { key, label, disabled }
        : { key, disabled };
    }),
  );
  /** Drops the letters typed as the open menu leaves the page. */
  const forgetTyped = (): (() => void) => navigation.forget;

  // Says that the button now opens a menu: before scripts run it only shows
  // a popover, and the server's drawing says nothing of a menu. It runs once,
  // after the first drawing.
  $effect(() => {
    isMounted = true;
    // A reader may have opened the popover before scripts ran: it becomes
    // the menu in place, and a link that had the focus hands it to its item.
    const panel = panelRef;
    if (panel === undefined || !panel.matches(":popover-open")) return;
    const focused = readTree(panel)?.activeElement ?? null;
    const at = [...panel.querySelectorAll(":scope > .ds > *")].findIndex(
      (entry) => entry === focused,
    );
    startsAt = at === -1 ? "kept" : at;
    isOpen = true;
  });

  /** Focus the item the menu opens on, once the open menu is drawn. */
  const focusStartingItem = (menu: HTMLElement): void => {
    if (startsAt === "kept") return;
    const at =
      typeof startsAt === "number"
        ? startsAt
        : startsAt === "last"
          ? enabled.at(-1)
          : enabled.at(0);
    if (at === undefined) menu.focus();
    else moveTo(at);
  };

  const handleTriggerKeydown = (
    event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  ): void => {
    onkeydown?.(event);
    if (event.defaultPrevented) return;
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

  const focusTrigger = (panel: HTMLElement): void =>
    readTree(panel)?.getElementById(triggerId)?.focus();

  // The focus goes back before the panel closes, not once it has: by the time
  // a browser tells of a closed panel, a fast reader can be on another
  // control. The browser's own return is not enough: Chromium makes none in a
  // shadow root, and one in Safari, where a press focuses no button, goes to
  // what had the focus before the press.
  const handleBeforeToggle = (
    event: ToggleEvent & { currentTarget: HTMLElement },
  ): void => {
    if (event.newState !== "closed") return;
    const panel = event.currentTarget;
    hadFocus = panel.contains(readTree(panel)?.activeElement ?? null);
    if (hadFocus) focusTrigger(panel);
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
    // A choice that moves the button's column takes the button off the page
    // for a moment, and the focus with it.
    const panel = event.currentTarget;
    const { activeElement, body } = panel.ownerDocument;
    if (activeElement === null || activeElement === body) focusTrigger(panel);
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
    const isPage = event.key === "PageUp" || event.key === "PageDown";
    const isLetter = event.key.length === 1 && !event.ctrlKey && !event.metaKey;
    const target =
      event.key === "ArrowDown"
        ? step(1)
        : event.key === "ArrowUp"
          ? step(-1)
          : event.key === "Home"
            ? enabled.at(0)
            : event.key === "End"
              ? enabled.at(-1)
              : isPage
                ? navigation.page(event.key, navigated, current)
                : isLetter
                  ? navigation.type(event.key, navigated, current)
                  : undefined;
    if (target === undefined && !isLetter && !isPage) return;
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

{#snippet words(entry: DropdownMenuItem)}<span class="label">{#if content}{@render content(entry)}{:else}{entry.label}{/if}</span>{/snippet}

<IconButton {...rest} id={triggerId} type="button" importance="tertiary" {icon} popovertarget={panelId} style={[style, `anchor-name: ${anchorName}`].filter(Boolean).join("; ")} aria-haspopup={isMounted ? "menu" : undefined} aria-expanded={isMounted ? isOpen : undefined} aria-controls={isMounted ? panelId : undefined} onkeydown={handleTriggerKeydown} /><div bind:this={panelRef} id={panelId} popover="auto" tabindex="-1" class="ds dropdown-button-panel surface" style="position-anchor: {anchorName}" onbeforetoggle={handleBeforeToggle} ontoggle={handleToggle}>{#if isOpen}<div class="ds dropdown-button-menu" role="menu" aria-orientation="vertical" aria-label={label} aria-labelledby={label === undefined ? triggerId : undefined} tabindex="-1" onkeydown={handleMenuKeydown} {@attach focusStartingItem} {@attach forgetTyped}>{#each items as entry, at (entry.key)}{#if isItem(entry)}<div class={["ds dropdown-button-menu-item", { disabled: entry.disabled }]} role="menuitem" tabindex={at === current ? 0 : -1} aria-disabled={entry.disabled ? true : undefined} data-requires-script="" onclick={(event) => choose(event, entry)} onkeydown={handleItemKeydown} onfocus={() => { current = at; }} onmousemove={() => { if (entry.disabled !== true && current !== at) moveTo(at); }}>{@render words(entry)}</div>{:else}<hr class="separator" />{/if}{/each}</div>{:else}<div class="ds dropdown-button-menu" data-requires-script={hasLink ? undefined : ""}>{#each items as entry (entry.key)}{#if !isItem(entry)}<hr class="separator" data-requires-script={waitingSeparators.has(entry.key) ? "" : undefined} />{:else if isLink(entry)}<a class="ds dropdown-button-menu-item" href={entry.href}>{@render words(entry)}</a>{:else}<div class={["ds dropdown-button-menu-item", { disabled: entry.disabled }]} data-requires-script="">{@render words(entry)}</div>{/if}{/each}</div>{/if}</div>

<!-- @component
An icon button and the menu of actions it opens, following the menu button
pattern: the arrow keys, Home, End, PageUp, PageDown and typing the first
letters of an item's words move between the items, Enter and Space choose one,
and Escape, Tab, a choice or a press outside close the menu. The menu is a
native popover, the very next element after its button, as the shared sheets
expect. The rest of the props reach the button, which needs a
name. Before scripts run, an item that leads somewhere is a link, and the
others wait.
-->
