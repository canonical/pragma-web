import { html, nothing } from "lit";

/** One item: a link before scripts run, a button after. */
export type DrawnItem = {
  readonly id: string;
  readonly label: string;
  readonly disabled: boolean;
  readonly href?: string | null;
  readonly choose: () => void;
};

type Menu = {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
  /** Whether its items are links, for want of scripts. */
  readonly linked?: boolean;
  /** Why nothing can change yet, above the items. */
  readonly waiting: string | null;
  readonly items: readonly DrawnItem[];
};

const ITEM = "[data-control]:not(:disabled)";

/** Up and Down through the items, as a menu's keys do. */
const walk = (event: KeyboardEvent): void => {
  const menu = event.currentTarget as HTMLElement;
  const items = [...menu.querySelectorAll<HTMLElement>(ITEM)];
  const at = items.indexOf(event.target as HTMLElement);
  const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[
    event.key
  ];
  if (next !== undefined) {
    event.preventDefault();
    items.at(next % items.length)?.focus();
  }
};

/** A button and the native popover of items it opens. */
export default function renderMenu({
  id,
  label,
  disabled = false,
  linked = false,
  waiting,
  items,
}: Menu): unknown {
  // Before scripts run these are plain links: no menu's keys work yet.
  const role = linked ? nothing : "menu";
  return html`<button
      type="button"
      class="menu-trigger"
      data-control=${id}
      popovertarget=${id}
      aria-haspopup=${role}
      aria-label=${label}
      ?disabled=${disabled}
    ></button><div
      id=${id}
      popover
      role=${role}
      aria-label=${label}
      @keydown=${walk}
      @toggle=${({ target, newState }: ToggleEvent) => {
        const menu = target as HTMLElement;
        const isOpen = newState === "open";
        menu.previousElementSibling?.setAttribute(
          "aria-expanded",
          String(isOpen),
        );
        if (isOpen) {
          menu.querySelector<HTMLElement>(ITEM)?.focus();
        }
      }}
    >${waiting === null ? nothing : html`<button type="button" role="menuitem" disabled>${waiting}</button>`}${items.map(
      ({ id: item, label: text, disabled: isOff, href, choose }) =>
        href != null && !isOff
          ? html`<a data-control=${`${id}:${item}`} href=${href}>${text}</a>`
          : html`<button
              type="button"
              data-control=${`${id}:${item}`}
              role="menuitem"
              tabindex="-1"
              ?disabled=${isOff}
              @click=${({ currentTarget }: Event) => {
                (currentTarget as Element)
                  .closest<HTMLElement>("[popover]")
                  ?.hidePopover();
                choose();
              }}
            >${text}</button>`,
    )}</div>`;
}
