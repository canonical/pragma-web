<script module lang="ts">
  /** An item of the core's, with what choosing it does. */
  export type MenuEntry = {
    readonly id: string;
    readonly label: string;
    readonly disabled: boolean;
    /** Where the item leads before scripts run. */
    readonly href?: string | null;
    readonly onchoose: () => void;
  };
</script>

<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import { getRoot } from "../DataViews/context.js";
  import Icon from "./Icon.svelte";

  let {
    label,
    icon,
    waiting,
    entries,
    disabled = false,
    class: className,
  }: {
    label: string;
    icon: string;
    /** Why nothing can be chosen yet, said above the items. */
    waiting: string | null;
    /** In groups, a line between two. */
    entries: readonly (readonly MenuEntry[])[];
    disabled?: boolean;
    class?: ClassValue;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  let menu: HTMLElement;
  let isOpen = $state(false);
  const groups = $derived(
    [
      waiting === null
        ? []
        : [
            {
              id: "waiting",
              label: waiting,
              disabled: true,
              onchoose: () => {},
            },
          ],
      ...entries,
    ].filter((group) => group.length > 0),
  );

  // A reader may open it before scripts run, when nothing heard it.
  $effect(() => {
    isOpen = menu.matches(":popover-open");
  });

  const focusItem = (key: string): boolean => {
    const items = [...menu.querySelectorAll<HTMLElement>("[role=menuitem]")];
    const at = items.findIndex((item) => item === document.activeElement);
    const next = {
      ArrowDown: at + 1,
      ArrowUp: at <= 0 ? items.length - 1 : at - 1,
      Home: 0,
      End: items.length - 1,
    }[key];
    if (next === undefined) return false;
    items[next % items.length]?.focus();
    return true;
  };
</script>

<button
  type="button"
  class={["ds button icon-button tertiary", className]}
  aria-label={label}
  aria-haspopup={root.hydrated ? "menu" : undefined}
  aria-expanded={isOpen}
  popovertarget={uid}
  {disabled}><Icon {icon} /></button
>
<div
  bind:this={menu}
  id={uid}
  popover
  role={root.hydrated ? "menu" : undefined}
  tabindex="-1"
  class="ds menu"
  ontoggle={(event) => {
    isOpen = event.newState === "open";
    if (isOpen) focusItem("Home");
  }}
  onkeydown={(event) => {
    if (event.key === "Tab") menu.hidePopover();
    else if (focusItem(event.key)) event.preventDefault();
  }}
>
  {#each groups as group, at (group[0]?.id)}
    {#if at > 0}<hr />{/if}
    {#each group as { id, label: text, disabled: off, href, onchoose } (id)}
      {#if root.hydrated}
        <button
          type="button"
          id="{uid}-{id}"
          role="menuitem"
          tabindex="-1"
          aria-disabled={off ? "true" : undefined}
          onclick={() => {
            if (off) return;
            onchoose();
            menu.hidePopover();
          }}>{text}</button
        >
      {:else if href && !off}
        <!-- A plain link until a menu's keys work. -->
        <a id="{uid}-{id}" {href}>{text}</a>
      {/if}
    {/each}
  {/each}
</div>
