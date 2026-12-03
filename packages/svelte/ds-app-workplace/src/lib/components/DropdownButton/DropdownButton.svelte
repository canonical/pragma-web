<script lang="ts">
  import { Button } from "@canonical/svelte-ds-global";
  import { ChevronDownIcon } from "@canonical/svelte-icons";
  import { usePositionArea } from "../../hooks/index.js";
  import type { DropdownButtonItem, DropdownButtonProps } from "./types.js";
  import "./styles.css";

  let {
    groups,
    value = $bindable(),
    placeholder,
    onValueChange,
    menuLabel,
    children,
    id,
    class: className,
    importance = "tertiary",
    type = "button",
    disabled,
    loading,
    onkeydown,
    ...rest
  }: DropdownButtonProps = $props();

  const componentId = $props.id();
  const triggerId = $derived(id ?? `${componentId}-trigger`);
  const menuId = `${componentId}-menu`;
  const anchorName = `--dropdown-button-${componentId}`;
  const visibleGroups = $derived(groups.filter((group) => group.length > 0));
  const items = $derived(visibleGroups.flat());
  const indexedGroups = $derived.by(() => {
    let index = 0;
    return visibleGroups.map((group) =>
      group.map((item) => ({ item, index: index++ })),
    );
  });
  const selectedIndex = $derived(
    items.findIndex((item) => item.value === value),
  );

  let rootRef = $state<HTMLDivElement>();
  let menuRef = $state<HTMLDivElement>();
  let open = $state(false);
  let search = "";
  let searchTime = 0;

  const { triggerAttachment, targetAttachment, targetStyle } = usePositionArea(
    () => "block-end span-inline-end",
    () => open,
    () => "flip-block, flip-inline, flip-inline flip-block",
  );

  function triggerElement(): HTMLButtonElement | null {
    return rootRef?.querySelector("button") ?? null;
  }

  function focusItem(index: number): void {
    menuRef
      ?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')
      [index]?.focus();
  }

  function close(restoreFocus = false): void {
    menuRef?.hidePopover();
    if (restoreFocus) triggerElement()?.focus();
  }

  function handleTriggerKeydown(
    event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  ): void {
    onkeydown?.(event);
    if (
      loading ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    menuRef?.showPopover();
    focusItem(
      event.key === "ArrowUp" ? items.length - 1 : Math.max(selectedIndex, 0),
    );
  }

  // Set before the menu shows, so a Floating UI fallback positions it before it paints.
  function handleBeforeToggle(event: ToggleEvent): void {
    open = event.newState === "open";
  }

  function handleToggle(event: ToggleEvent): void {
    open = event.newState === "open";
    search = "";
    if (open && !menuRef?.contains(menuRef.ownerDocument.activeElement)) {
      focusItem(Math.max(selectedIndex, 0));
    }
  }

  function handleItemKeydown(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Tab") {
      close(true);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.shiftKey && event.key.length !== 1) return;
    let target: number;
    switch (event.key) {
      case "ArrowDown":
        target = (index + 1) % items.length;
        break;
      case "ArrowUp":
        target = (index - 1 + items.length) % items.length;
        break;
      case "Home":
        target = 0;
        break;
      case "End":
        target = items.length - 1;
        break;
      default: {
        if (event.key.length !== 1 || event.key === " ") return;
        const now = performance.now();
        search = now - searchTime < 500 ? search + event.key : event.key;
        searchTime = now;
        const query = [...search].every((letter) => letter === search[0])
          ? search[0]
          : search;
        target = items.findIndex((_, offset) => {
          const candidate = items[(index + offset + 1) % items.length];
          return candidate.label
            .toLocaleLowerCase()
            .startsWith(query.toLocaleLowerCase());
        });
        if (target === -1) return;
        target = (index + target + 1) % items.length;
      }
    }
    event.preventDefault();
    focusItem(target);
  }

  function choose(item: DropdownButtonItem): void {
    if (item.disabled || disabled || loading) return;
    if (item.value !== value) {
      value = item.value;
      onValueChange?.(item.value, item);
    }
    close(true);
  }

  function handleFocusout(event: FocusEvent): void {
    if (
      event.relatedTarget instanceof Node &&
      !rootRef?.contains(event.relatedTarget)
    ) {
      close();
    }
  }

  $effect(() => {
    if (disabled || loading || items.length === 0) close();
  });
</script>

<div bind:this={rootRef} class="ds dropdown-button" dir={rest.dir} onfocusout={handleFocusout}>
  <Button
    {...rest}
    id={triggerId}
    class={["trigger", className]}
    {type}
    {importance}
    disabled={disabled || items.length === 0}
    {loading}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={menuId}
    popovertarget={menuId}
    style={[rest.style, `anchor-name: ${anchorName}`]
      .filter(Boolean)
      .join("; ")}
    onkeydown={handleTriggerKeydown}
    {@attach triggerAttachment}
  >
    <span class="trigger-content">
      <span class="trigger-label">
        {#if children}
          {@render children()}
        {:else}
          {items[selectedIndex]?.label ?? placeholder}
        {/if}
      </span>
      <ChevronDownIcon class="chevron" aria-hidden="true" />
    </span>
  </Button>
  <div
    bind:this={menuRef}
    id={menuId}
    class="menu"
    role="menu"
    aria-label={menuLabel}
    aria-labelledby={menuLabel ? undefined : triggerId}
    popover="auto"
    onbeforetoggle={handleBeforeToggle}
    ontoggle={handleToggle}
    style={targetStyle()}
    style:position-anchor={anchorName}
    {@attach targetAttachment}
  >
    {#each indexedGroups as group, groupIndex (groupIndex)}
      {#if groupIndex > 0}<hr />{/if}
      {#each group as entry (entry.item.value)}
        <button
          type="button"
          class="item"
          role="menuitemradio"
          aria-checked={entry.item.value === value}
          aria-disabled={entry.item.disabled || undefined}
          tabindex="-1"
          onclick={() => choose(entry.item)}
          onkeydown={(event) => handleItemKeydown(event, entry.index)}
        >
          <span class="item-label">{entry.item.label}</span>
        </button>
      {/each}
    {/each}
  </div>
</div>

<!-- @component
`DropdownButton` selects one choice from a grouped menu. The trigger uses the
global Button and displays the selected label, or custom children. Consumers
own the choices and may bind value or handle onValueChange.

Disabled choices remain focusable for discovery but cannot be selected. Arrow
keys, Home, End and typing move focus without changing selection. Enter or Space
selects; Escape restores trigger focus; Tab closes and leaves the control.
Each value must be unique across all groups. Empty groups are omitted, and an
empty menu disables the trigger. With no matching value, provide a placeholder
or custom children. Native button attributes, classes, icons and loading states
are forwarded to the trigger.

`import { DropdownButton } from "@canonical/svelte-ds-app-workplace";`

## Example Usage
```svelte
<DropdownButton
  aria-label="Sort by"
  groups={[[{ value: "name", label: "Name" }], [{ value: "tenure", label: "Tenure" }]]}
  bind:value={sort}
/>
```
-->