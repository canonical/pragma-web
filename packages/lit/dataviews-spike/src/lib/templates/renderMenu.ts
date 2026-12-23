import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";

/** One item: a link before scripts run, a button after. */
export type MenuItem = {
  readonly label: string;
  readonly disabled: boolean;
  readonly href: string | null;
  readonly choose: () => void;
};

type Menu = {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
  readonly items: readonly MenuItem[];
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
  items,
}: Menu): unknown {
  // Before scripts run these are plain links: no menu's keys work yet.
  const isScripted = items.every(({ href }) => href === null);
  const role = isScripted ? "menu" : nothing;
  return html`<button
      type="button"
      class="menu-trigger"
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
    >${items.map(({ label: text, disabled: isOff, href, choose }, at) =>
      href !== null && !isOff
        ? html`<a data-control=${`${id}:${at}`} href=${href}>${text}</a>`
        : html`<button
            type="button"
            data-control=${`${id}:${at}`}
            role="menuitem"
            tabindex="-1"
            ?disabled=${isOff}
            aria-disabled=${ifDefined(isOff ? "true" : undefined)}
            @click=${({ currentTarget }: Event) => {
              (currentTarget as Element)
                .closest<HTMLElement>("[popover]")
                ?.hidePopover();
              choose();
            }}
          >${text}</button>`,
    )}</div>`;
}
