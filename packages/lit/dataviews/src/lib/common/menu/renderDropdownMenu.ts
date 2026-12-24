import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import renderIconButton from "../templates/renderIconButton.js";
import type MenuController from "./MenuController.js";
import type { DropdownMenu, MenuEntry } from "./types.js";

const menuCssClassName = "ds dropdown-button-menu";
const itemCssClassName = "ds dropdown-button-menu-item";
const panelCssClassName = "ds dropdown-button-panel";

type Item = Extract<MenuEntry, { readonly kind: "item" }>;

const isItem = (entry: MenuEntry): entry is Item => entry.kind === "item";

/** The items a menu's keys reach, in order. */
const listEnabled = (entries: readonly MenuEntry[]): readonly Item[] =>
  entries.filter(isItem).filter(({ disabled }) => !disabled);

/** A name CSS takes, from an id that may hold anything. */
const spellAnchor = (id: string): string => `--${id.replace(/[^\w-]/g, "_")}`;

const readPanel = (event: Event): HTMLElement | null =>
  (event.currentTarget as Element).closest<HTMLElement>("[popover]");

const isShown = (panel: HTMLElement | null): boolean =>
  panel?.matches(":popover-open") === true;

/**
 * A private copy of the design system's DropdownButton, which is not released
 * yet: an icon button, and the menu it opens in a native popover. The
 * platform opens and closes the popover, by the button, by Escape and by a
 * press elsewhere; while it is open its items are one tab stop, walked by the
 * arrows, Home and End, and chosen by a press, Enter or Space. Focus goes
 * back to the button as the menu closes with the focus in it.
 *
 * @param menus - The state of the menus of this shadow root.
 * @param menu - The menu drawn.
 * @returns The button and its popover, for a place where scripts run.
 */
export default function renderDropdownMenu(
  menus: MenuController,
  {
    id,
    icon,
    className,
    triggerLabelledBy,
    label,
    labelledBy,
    entries,
    onSelect,
  }: DropdownMenu,
): TemplateResult {
  const triggerId = `${id}-trigger`;
  const panelId = `${id}-panel`;
  const open = menus.open === id;
  const enabled = listEnabled(entries);

  /** Up and Down on the button open the menu on its first or last item. */
  const handleTriggerKey = (event: KeyboardEvent): void => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return;
    }
    event.preventDefault();
    const last = event.key === "ArrowUp";
    const panel = (event.currentTarget as Element)
      .nextElementSibling as HTMLElement | null;
    if (isShown(panel)) {
      const item = last ? enabled.at(-1) : enabled.at(0);
      if (item !== undefined) {
        menus.activate(item.key);
      }
      return;
    }
    menus.intent = last ? "last" : "first";
    panel?.showPopover();
  };

  /** As the platform opens or closes the popover, before it is drawn so. */
  const handleBeforeToggle = (event: Event): void => {
    const panel = event.currentTarget as HTMLElement;
    const { newState } = event as ToggleEvent;
    if (newState === "open") {
      const first = menus.intent === "last" ? enabled.at(-1) : enabled.at(0);
      menus.set(id, first?.key ?? null);
      return;
    }
    // A popover in a shadow root does not give the focus back by itself:
    // the platform compares the document's active element, the host here.
    const root = panel.getRootNode() as ShadowRoot | Document;
    const hadFocus = panel.contains(root.activeElement);
    if (menus.open === id) {
      menus.set(null, null);
    }
    if (hadFocus) {
      root.getElementById(triggerId)?.focus();
    }
  };

  /** Once it is open and drawn, its tab stop takes the focus. */
  const handleToggle = (event: Event): void => {
    if ((event as ToggleEvent).newState === "open" && menus.open === id) {
      menus.focusActive();
    }
  };

  const handleMenuKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      // The platform's: it closes the popover, and must hear the key.
      return;
    }
    // The menu's other keys are its own: no heading under it hears them.
    event.stopPropagation();
    const panel = readPanel(event);
    if (event.key === "Tab") {
      event.preventDefault();
      panel?.hidePopover();
      return;
    }
    const at = enabled.findIndex(({ key }) => key === menus.active);
    const next = {
      ArrowDown: enabled.at((at + 1) % enabled.length),
      ArrowUp: enabled.at(at - 1),
      Home: enabled.at(0),
      End: enabled.at(-1),
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      menus.activate(next.key);
    }
  };

  const choose = (event: Event, { key, disabled }: Item): void => {
    event.stopPropagation();
    if (disabled) {
      event.preventDefault();
      return;
    }
    const panel = readPanel(event);
    onSelect(key);
    panel?.hidePopover();
  };

  const handleItemKey = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).click();
  };

  const renderItem = (item: Item): TemplateResult =>
    html`<div
      class=${[itemCssClassName, item.disabled && "disabled"]
        .filter(Boolean)
        .join(" ")}
      role=${open ? "menuitem" : nothing}
      tabindex=${open ? (menus.active === item.key ? "0" : "-1") : nothing}
      aria-disabled=${open && item.disabled ? "true" : nothing}
      data-requires-script
      @click=${(event: Event) => choose(event, item)}
      @keydown=${handleItemKey}
      @focus=${() => {
        if (open && !item.disabled) {
          menus.activate(item.key);
        }
      }}
      @mousemove=${() => {
        if (open && !item.disabled) {
          menus.activate(item.key);
        }
      }}
    ><span class="label">${item.label}</span></div>`;

  return html`${renderIconButton({
    icon,
    id: triggerId,
    className,
    labelledBy: triggerLabelledBy,
    popoverTarget: panelId,
    hasPopup: "menu",
    expanded: open,
    controls: panelId,
    anchorName: spellAnchor(panelId),
    onKeyDown: handleTriggerKey,
  })}<div
    id=${panelId}
    popover="auto"
    tabindex="-1"
    class=${`${panelCssClassName} surface`}
    style=${`position-anchor: ${spellAnchor(panelId)}`}
    @beforetoggle=${handleBeforeToggle}
    @toggle=${handleToggle}
  ><div
      class=${menuCssClassName}
      role=${open ? "menu" : nothing}
      aria-orientation=${open ? "vertical" : nothing}
      aria-label=${open && labelledBy === undefined && label !== undefined ? label : nothing}
      aria-labelledby=${open ? (labelledBy ?? (label === undefined ? triggerId : nothing)) : nothing}
      tabindex=${open ? "-1" : nothing}
      ?data-requires-script=${!open}
      @keydown=${open ? handleMenuKey : undefined}
    >${repeat(
      entries,
      ({ key }) => key,
      (entry) =>
        isItem(entry)
          ? renderItem(entry)
          : html`<hr class="separator" ?data-requires-script=${!open} />`,
    )}</div></div>`;
}
