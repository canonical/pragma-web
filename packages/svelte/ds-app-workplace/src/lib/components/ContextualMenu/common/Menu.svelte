<script lang="ts">
  import { ChevronRightIcon } from "@canonical/svelte-icons";
  import { onDestroy } from "svelte";
  import { usePositionArea } from "../../../hooks/index.js";
  import type { ContextualMenuAction, ContextualMenuEntry } from "../types.js";
  import { hasAction } from "./hasAction.js";
  import Menu from "./Menu.svelte";

  interface Props {
    id: string;
    triggerId: string;
    anchorName: string;
    label?: string;
    items: readonly ContextualMenuEntry[];
    submenu?: boolean;
    initialFocus?: "first" | "last";
    shouldFocusOnOpen?: () => boolean;
    menuRef?: HTMLDivElement;
    open?: boolean;
    onSelect: (item: ContextualMenuAction) => void;
    onTab: () => void;
    onClose?: () => void;
    propagateOpen?: (open: boolean) => void;
  }

  let {
    id,
    triggerId,
    anchorName,
    label,
    items,
    submenu = false,
    initialFocus = "first",
    shouldFocusOnOpen = () => true,
    menuRef = $bindable(),
    open = $bindable(false),
    onSelect,
    onTab,
    onClose,
    propagateOpen,
  }: Props = $props();

  let direction = $state("ltr");
  let childOpen = $state<string>();
  let hoverOpenedChild: string | undefined;
  let hoverCloseTimer: ReturnType<typeof setTimeout> | undefined;
  let search = "";
  let lastTyped = 0;
  const hoverCloseDelay = 250;

  function cancelHoverClose(): void {
    clearTimeout(hoverCloseTimer);
  }

  onDestroy(cancelHoverClose);

  // The hook always falls back to physical Floating UI sides for inline areas.
  const { triggerAttachment, targetAttachment, targetStyle } = usePositionArea(
    () =>
      !submenu
        ? "block-end span-inline-end"
        : direction === "rtl"
          ? "inline-start span-block-end"
          : "inline-end span-block-end",
    () => open,
    () =>
      submenu
        ? "flip-inline, flip-block, flip-inline flip-block"
        : "flip-block, flip-inline, flip-inline flip-block",
  );

  // Attach the parent's trigger for Floating UI once the menu and trigger ID are available.
  $effect(() => {
    const trigger = getTrigger();
    if (trigger) return triggerAttachment(trigger);
  });

  function getTrigger(): HTMLElement | null | undefined {
    return menuRef?.ownerDocument.getElementById(triggerId);
  }

  function getChild(itemId: string): HTMLElement | null | undefined {
    return menuRef?.ownerDocument.getElementById(`${itemId}:menu`);
  }

  function handleSubmenuEnter(
    event: PointerEvent,
    itemId: string,
    disabled: boolean,
  ): void {
    if (event.pointerType !== "mouse" || disabled) return;
    cancelHoverClose();
    const child = getChild(itemId);
    if (!child || child.matches(":popover-open")) return;
    const previous = hoverOpenedChild ?? childOpen;
    const previousMenu = previous ? getChild(previous) : undefined;
    if (previousMenu?.contains(previousMenu.ownerDocument.activeElement))
      return;
    const trigger = child.ownerDocument.getElementById(itemId);
    if (!trigger) return;
    hoverOpenedChild = itemId;
    child.showPopover({ source: trigger });
  }

  function handleSubmenuLeave(event: PointerEvent, itemId: string): void {
    if (event.pointerType !== "mouse" || hoverOpenedChild !== itemId) return;
    cancelHoverClose();
    // Let the pointer cross the gap between the trigger and the top-layer submenu.
    hoverCloseTimer = setTimeout(() => {
      if (hoverOpenedChild !== itemId) return;
      const child = getChild(itemId);
      if (child?.contains(child.ownerDocument.activeElement)) return;
      hoverOpenedChild = undefined;
      child?.hidePopover();
    }, hoverCloseDelay);
  }

  function activateSubmenu(
    event: MouseEvent,
    itemId: string,
    disabled: boolean,
  ): void {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (hoverOpenedChild !== itemId) return;
    event.preventDefault();
    cancelHoverClose();
    hoverOpenedChild = undefined;
    const child = getChild(itemId);
    if (child?.matches(":popover-open")) {
      focus(child.querySelector<HTMLElement>('[role="menuitem"]') ?? undefined);
    }
  }

  function focus(item: HTMLElement | undefined): void {
    item?.focus({ preventScroll: true });
    item?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function menuItems(): HTMLButtonElement[] {
    return Array.from(
      menuRef?.querySelectorAll<HTMLButtonElement>(
        ':scope > [role="menuitem"], :scope > [role="none"] > [role="menuitem"]',
      ) ?? [],
    );
  }

  function close(): void {
    menuRef?.hidePopover();
    getTrigger()?.focus();
  }

  // Set before the menu shows, so a Floating UI fallback positions it before it paints.
  function handleBeforeToggle(event: ToggleEvent): void {
    open = event.newState === "open";
    const trigger = getTrigger();
    if (open && trigger) direction = getComputedStyle(trigger).direction;
  }

  function handleToggle(event: ToggleEvent): void {
    open = event.newState === "open";
    propagateOpen?.(open);
    if (open) {
      if (shouldFocusOnOpen()) {
        const entries = menuItems();
        focus(initialFocus === "last" ? entries.at(-1) : entries[0]);
      }
      return;
    }
    cancelHoverClose();
    hoverOpenedChild = undefined;
    search = "";
    childOpen = undefined;
    onClose?.();
  }

  function enterSubmenu(button: HTMLButtonElement): void {
    if (button.getAttribute("aria-disabled") === "true") return;
    const child = getChild(button.id);
    if (!child?.matches(":popover-open")) {
      button.click();
      return;
    }
    cancelHoverClose();
    hoverOpenedChild = undefined;
    child.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }

  function findMatchingItem(
    key: string,
    entries: HTMLButtonElement[],
    index: number,
  ): HTMLButtonElement | undefined {
    const now = performance.now();
    search = now - lastTyped < 500 ? search + key : key;
    lastTyped = now;
    const query = [...search].every((letter) => letter === search[0])
      ? search[0]
      : search;
    return entries
      .slice(index + 1)
      .concat(entries.slice(0, index + 1))
      .find((entry) =>
        entry.textContent
          ?.trim()
          .toLocaleLowerCase()
          .startsWith(query.toLocaleLowerCase()),
      );
  }

  function handleKey(event: KeyboardEvent, button: HTMLButtonElement): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Tab") {
      onTab();
      return;
    }
    const rtl = direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key === "Escape" || (submenu && event.key === back)) {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (
      event.key === forward &&
      button.getAttribute("aria-haspopup") === "menu"
    ) {
      event.preventDefault();
      enterSubmenu(button);
      return;
    }

    const entries = menuItems();
    const index = entries.indexOf(button);
    let next: HTMLElement | undefined;
    switch (event.key) {
      case "ArrowDown":
        next = entries[(index + 1) % entries.length];
        break;
      case "ArrowUp":
        next = entries[(index - 1 + entries.length) % entries.length];
        break;
      case "Home":
        next = entries[0];
        break;
      case "End":
        next = entries.at(-1);
        break;
      default:
        if (event.key.length !== 1 || event.key === " ") return;
        next = findMatchingItem(event.key, entries, index);
    }

    event.preventDefault();
    if (!next) return;
    if (childOpen && next.id !== childOpen) {
      getChild(childOpen)?.hidePopover();
    }
    focus(next);
  }
</script>

<div
  bind:this={menuRef}
  {id}
  class={["menu", submenu && "submenu"]}
  role="menu"
  aria-label={label}
  aria-labelledby={label ? undefined : triggerId}
  popover="auto"
  onbeforetoggle={handleBeforeToggle}
  ontoggle={handleToggle}
  style={targetStyle()}
  style:position-anchor={anchorName}
  {@attach targetAttachment}
>
  {#each items as item, index (item.key)}
    {@const itemId = `${id}:${encodeURIComponent(item.key)}`}
    {#if item.type === "separator"}
      <hr />
    {:else if item.type === "submenu"}
      {@const disabled = item.disabled || !hasAction(item.items)}
      {@const childAnchorName = `${anchorName}-${index}`}
      <div
        role="none"
        onpointerenter={(event) => handleSubmenuEnter(event, itemId, disabled)}
        onpointerleave={(event) => handleSubmenuLeave(event, itemId)}
      >
        <button
          type="button"
          id={itemId}
          role="menuitem"
          tabindex="-1"
          aria-disabled={disabled || undefined}
          aria-haspopup="menu"
          aria-expanded={childOpen === itemId}
          aria-controls={`${itemId}:menu`}
          popovertarget={`${itemId}:menu`}
          style:anchor-name={childAnchorName}
          onclick={(event) => activateSubmenu(event, itemId, disabled)}
          onkeydown={(event) => handleKey(event, event.currentTarget)}
        >
          <span>{item.label}</span>
          <ChevronRightIcon class="submenu-chevron" aria-hidden="true" />
        </button>
        <Menu
          id={`${itemId}:menu`}
          triggerId={itemId}
          anchorName={childAnchorName}
          items={item.items}
          submenu
          shouldFocusOnOpen={() => hoverOpenedChild !== itemId}
          {onSelect}
          {onTab}
          propagateOpen={(isOpen) => {
            if (isOpen) childOpen = itemId;
            else {
              if (childOpen === itemId) childOpen = undefined;
              if (hoverOpenedChild === itemId) hoverOpenedChild = undefined;
            }
          }}
        />
      </div>
    {:else}
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        aria-disabled={item.disabled || undefined}
        onclick={() => {
          if (!item.disabled) onSelect(item);
        }}
        onkeydown={(event) => handleKey(event, event.currentTarget)}
      >
        <span>{item.label}</span>
      </button>
    {/if}
  {/each}
</div>
