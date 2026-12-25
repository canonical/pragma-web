<script lang="ts">
  import { AssistiveText } from "../../common/AssistiveText/index.js";
  import { Badge } from "../../common/Badge/index.js";
  import { Button } from "../../common/Button/index.js";
  import { ConditionMark } from "../../common/ConditionMark/index.js";
  import { Icon } from "../../common/Icon/index.js";
  import { useScripted } from "../../reactivity/index.js";
  import type { FilterButtonProps } from "./types.js";
  import "@canonical/styles-dataviews/component/FilterButton/styles.css";

  let {
    label,
    condition,
    applied = 0,
    appliedLabel,
    children,
    open = $bindable(false),
    ontoggle,
    panelControl,
    id,
    type,
    style,
    class: className,
    ...rest
  }: FilterButtonProps = $props();

  /** What Tab reaches inside the panel, in document order. */
  const TABBABLE = [
    "a[href]",
    "button:not([disabled])",
    'input:not([disabled]):not([type="hidden"])',
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]",
  ]
    .map((selector) => `${selector}:not([tabindex="-1"])`)
    .join(", ");

  const scope = useScripted();
  const uid = $props.id();
  const panelId = `${uid}-panel`;
  const triggerId = $derived(id ?? `${uid}-trigger`);
  // An anchor name is a dashed identifier, which a generated id need not be.
  const anchorName = `--${panelId.replace(/[^\w-]/g, "_")}`;
  const isApplied = $derived(applied > 0);
  // A count above none is said in the host's words.
  // svelte-ignore state_referenced_locally
  if (isApplied && !appliedLabel) {
    throw new Error(
      "FilterButton: `appliedLabel` is required while `applied` is above 0.",
    );
  }

  let panelRef = $state<HTMLDivElement>();
  /** Whether focus was in the panel as it began to close. */
  let hadFocus = false;

  // Reads, once, a panel a reader opened before scripts ran: its toggle fired
  // before anything listened. Focus stays where the reader put it.
  $effect(() => {
    if (panelRef?.matches(":popover-open")) open = true;
  });
  // Shows or hides the panel when the host sets `open` to what the panel is
  // not: a toggle of the panel's own has set it already.
  $effect(() => {
    const panel = panelRef;
    if (panel === undefined || panel.matches(":popover-open") === open) return;
    if (open) panel.showPopover();
    else panel.hidePopover();
  });

  /**
   * Move focus to the first control in the panel that takes it, skipping
   * those inside a hidden or inert subtree and those the browser refuses.
   * With none, the panel takes focus.
   */
  const focusFirstControl = (panel: HTMLElement): void => {
    for (const control of panel.querySelectorAll<HTMLElement>(TABBABLE)) {
      if (control.closest("[hidden], [inert]")) continue;
      control.focus();
      if (panel.ownerDocument.activeElement === control) return;
    }
    panel.focus();
  };

  // Safari does not focus a button on a press, so the browser's own focus
  // return can land on the page: whether focus was inside is noted before
  // the panel closes, and it goes back to the trigger after.
  const handleBeforeToggle = (
    event: ToggleEvent & { currentTarget: HTMLDivElement },
  ): void => {
    const panel = event.currentTarget;
    if (event.target !== panel || event.newState !== "closed") return;
    hadFocus = panel.contains(panel.ownerDocument.activeElement);
  };

  const handleToggle = (
    event: ToggleEvent & { currentTarget: HTMLDivElement },
  ): void => {
    ontoggle?.(event);
    const panel = event.currentTarget;
    // A popover nested in the panel reports its own toggles.
    if (event.target !== panel) return;
    open = event.newState === "open";
    if (open) {
      focusFirstControl(panel);
      return;
    }
    if (!hadFocus) return;
    hadFocus = false;
    // The press that closed the panel can have moved focus on already.
    const { activeElement, body } = panel.ownerDocument;
    if (activeElement === body || panel.contains(activeElement)) {
      panel.ownerDocument.getElementById(triggerId)?.focus();
    }
  };
</script>

{#snippet name()}{#if typeof label === "string"}{label}{:else}{@render label()}{/if}{/snippet}

<Button {...rest} type={type ?? "button"} id={triggerId} importance="tertiary" class={["ds filter-button", className]} popovertarget={panelId} style={[style, `anchor-name: ${anchorName}`].filter(Boolean).join("; ")} aria-haspopup={scope.scripted ? "dialog" : undefined} aria-expanded={scope.scripted ? open : undefined} aria-controls={scope.scripted ? panelId : undefined}><!-- While applied, one hidden span carries the whole name, so no browser spaces its comma apart. -->{#if isApplied}<span aria-hidden="true">{@render name()}</span>{#if condition}<ConditionMark class="mark" {condition} />{/if}<AssistiveText>{@render name()}, {appliedLabel}</AssistiveText><Badge value={applied} title={appliedLabel ?? ""} />{:else}{@render name()}{/if}<span class="chevron"><Icon icon="chevron-down" /></span></Button><div bind:this={panelRef} id={panelId} data-control={panelControl} popover="auto" tabindex="-1" class="ds filter-button-panel surface" style="position-anchor: {anchorName}" role={scope.scripted ? "dialog" : undefined} aria-labelledby={scope.scripted ? triggerId : undefined} onbeforetoggle={handleBeforeToggle} ontoggle={handleToggle}>{@render children()}</div>

<!-- @component
A filter button opens the controls of one filter and shows whether that
filter applies, and how many values it holds. Unlike **DropdownButton**, its
purpose is filtering, and it carries an applied state. Unlike **Chip**, it
opens a filter's controls rather than standing for an applied value. It
serves the few filters people use most beside a search or a query bar, such
as status, tags or pool.

Its panel is a native popover, the very next element after the button, one
surface above its host's: tethered to the trigger and, once scripts run, a
dialog named by it. Opening it moves focus to its first control; closing it
with focus inside gives focus back to the trigger. Bind `open` to open or
close it from outside.

It is private to the package: the query bar draws it, and no entry exports
it.

@throws While `applied` is above 0 with no `appliedLabel`.

@implements ds:global_dataviews.component.filter_button
-->
