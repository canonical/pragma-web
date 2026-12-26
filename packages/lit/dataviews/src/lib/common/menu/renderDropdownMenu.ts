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

/**
 * The separators that would dangle before scripts run, when the items around
 * them are hidden: each stands only between two groups that hold a link.
 */
const listScriptOnlySeparators = (
  entries: readonly MenuEntry[],
): ReadonlySet<string> => {
  // Each separator opens a group; the first group has none.
  const groups = [{ separator: "", hasLink: false }];
  for (const entry of entries) {
    if (!isItem(entry)) {
      groups.push({ separator: entry.key, hasLink: false });
    } else if (entry.href !== undefined) {
      groups[groups.length - 1] = {
        separator: groups.at(-1)?.separator ?? "",
        hasLink: true,
      };
    }
  }
  return new Set(
    groups
      .slice(1)
      .filter(
        (after, before) => !(groups[before]?.hasLink === true && after.hasLink),
      )
      .map(({ separator }) => separator),
  );
};

const isShown = (panel: HTMLElement | null): boolean =>
  panel?.matches(":popover-open") === true;

/**
 * A private copy of the design system's DropdownButton, which is not released
 * yet: an icon button, and the menu it opens in a native popover. The
 * platform opens and closes the popover, by the button, by Escape and by a
 * press elsewhere; while it is open its items are one tab stop, walked by the
 * arrows, Home, End, Page Up and Page Down, and the first letters of an
 * item's words, and chosen by a press, Enter or Space. Focus goes back to the
 * button as the menu closes with the focus in it.
 *
 * Before scripts run the popover is a plain list: an item with an `href` is
 * a link, and every other item waits, hidden, as does a menu with no link.
 *
 * @param menus - The state of the menus of this shadow root.
 * @param menu - The menu drawn.
 * @returns The button and its popover.
 */
export default function renderDropdownMenu(
  menus: MenuController,
  {
    id,
    icon,
    className,
    triggerLabel,
    triggerLabelledBy,
    disabled = false,
    scripted = true,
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
      return;
    }
    if (event.key === "PageDown" || event.key === "PageUp") {
      event.preventDefault();
      menus.jump(event.key, entries);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      menus.typeLetter(event.key, entries);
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

  const hasLink = entries.some(
    (entry) => isItem(entry) && entry.href !== undefined,
  );
  const scriptOnly = listScriptOnlySeparators(entries);
  /** A link is the platform's to follow: it takes no listener. */
  const renderLink = (item: Item): TemplateResult =>
    html`<a class=${itemCssClassName} href=${item.href ?? nothing}
      ><span class="label">${item.label}</span></a
    >`;
  const renderItem = (item: Item): TemplateResult =>
    item.href !== undefined
      ? renderLink(item)
      : html`<div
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
    label: triggerLabel,
    labelledBy: triggerLabelledBy,
    disabled,
    popoverTarget: panelId,
    // What the menu button pattern adds is said once scripts keep it true.
    hasPopup: scripted ? "menu" : undefined,
    expanded: scripted ? open : undefined,
    controls: scripted ? panelId : undefined,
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
      ?data-requires-script=${!open && !hasLink}
      @keydown=${open ? handleMenuKey : undefined}
    >${repeat(
      entries,
      ({ key }) => key,
      (entry) =>
        isItem(entry)
          ? renderItem(entry)
          : html`<hr
              class="separator"
              ?data-requires-script=${!open && scriptOnly.has(entry.key)}
            />`,
    )}</div></div>`;
}
