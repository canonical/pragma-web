<script lang="ts">
  import { Button } from "@canonical/svelte-ds-global";
  import { hasAction } from "./common/hasAction.js";
  import Menu from "./common/Menu.svelte";
  import type { ContextualMenuAction, ContextualMenuProps } from "./types.js";
  import "./styles.css";

  let {
    label,
    items,
    onSelect,
    id,
    class: className,
    importance = "tertiary",
    type = "button",
    disabled,
    onkeydown,
    ...rest
  }: ContextualMenuProps = $props();

  const componentId = $props.id();
  const triggerId = $derived(id ?? `${componentId}-trigger`);
  const menuId = `${componentId}-menu`;
  const anchorName = `--contextual-menu-${componentId}`;
  const hasActions = $derived(hasAction(items));
  let menuRef = $state<HTMLDivElement>();
  let open = $state(false);
  let initialFocus = $state<"first" | "last">("first");

  function close(restoreFocus: boolean): void {
    menuRef?.hidePopover();
    if (restoreFocus) {
      menuRef?.ownerDocument.getElementById(triggerId)?.focus();
    }
  }

  function select(item: ContextualMenuAction): void {
    close(true);
    onSelect(item);
  }

  function handleFocusout(
    event: FocusEvent & { currentTarget: HTMLDivElement },
  ): void {
    const next = event.relatedTarget;
    if (next instanceof Node && !event.currentTarget.contains(next)) {
      close(false);
    }
  }

  function handleTriggerKeydown(
    event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  ): void {
    onkeydown?.(event);
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    initialFocus = event.key === "ArrowUp" ? "last" : "first";
    menuRef?.showPopover({ source: event.currentTarget });
  }

  // Close an open popover if the trigger becomes disabled or loses all actions.
  $effect(() => {
    if (disabled || !hasActions) close(false);
  });
</script>

<div class="ds contextual-menu" dir={rest.dir} onfocusout={handleFocusout}>
  <Button
    {...rest}
    id={triggerId}
    class={["trigger", className]}
    {type}
    {importance}
    disabled={disabled || !hasActions}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={menuId}
    popovertarget={menuId}
    style={[rest.style, `anchor-name: ${anchorName}`]
      .filter(Boolean)
      .join("; ")}
    onkeydown={handleTriggerKeydown}
  />
  <Menu
    id={menuId}
    {triggerId}
    {anchorName}
    {label}
    {items}
    {initialFocus}
    bind:menuRef
    bind:open
    onSelect={select}
    onTab={() => close(true)}
    onClose={() => (initialFocus = "first")}
  />
</div>

<!-- @component
A button that opens a menu of commands. The trigger is a global Button: pass
its content as children and, optionally, an `icon`; an icon-only trigger needs
an `aria-label`. `label` names the menu and defaults to the trigger's name.
`onSelect` receives the activated action; the menu does not store a selected
value. Entries can be actions, separators or nested submenus, with keys unique
within each level. Native button attributes and classes are forwarded to the
trigger.

Hovering with a mouse opens a submenu without moving focus; a click or tap opens
it and focuses its first item. Arrow keys, Home, End and typing move focus;
Enter or Space activates. The inline-end arrow enters a submenu, and the
inline-start arrow or Escape returns to its parent. Tab closes the menu.

`import { ContextualMenu } from "@canonical/svelte-ds-app-workplace";`
-->
