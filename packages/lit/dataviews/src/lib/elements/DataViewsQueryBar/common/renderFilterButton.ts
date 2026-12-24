import { html, nothing, type TemplateResult } from "lit";
import renderIcon from "../../../common/templates/renderIcon.js";
import renderAssistiveText from "./renderAssistiveText.js";
import renderBadge from "./renderBadge.js";
import renderConditionMark from "./renderConditionMark.js";
import type { Condition } from "./types.js";

const componentCssClassName = "ds filter-button";
const panelCssClassName = "ds filter-button-panel";

/** What Tab reaches inside a panel, in document order. */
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

/** The element with the focus in the tree a panel is drawn in. */
const readActive = (panel: Element): Element | null =>
  (panel.getRootNode() as Document | ShadowRoot).activeElement;

/**
 * Move focus to the first control in the panel that takes it, skipping
 * those inside a hidden or inert subtree and those the browser refuses. With
 * none, the panel takes focus.
 */
const focusFirstControl = (panel: HTMLElement): void => {
  for (const control of panel.querySelectorAll<HTMLElement>(TABBABLE)) {
    if (control.closest("[hidden], [inert]") !== null) continue;
    control.focus();
    if (readActive(panel) === control) return;
  }
  panel.focus();
};

/** The panels that had the focus as they began to close. */
const hadFocus = new WeakSet<Element>();

/**
 * A filter button opens the controls of one filter and shows whether that
 * filter applies, and how many values it holds: a tertiary button, and a
 * native popover tethered to it on the surface above its host's, which is a
 * dialog named by the button once scripts run. Opening the panel moves
 * focus to its first control; closing it with focus inside gives focus back
 * to the button.
 *
 * @implements ds:global_dataviews.component.filter_button
 *
 * @param props - The button's words and its state, the panel's content, and
 * the id both are spelled from, which is the panel's own among its root's.
 * @returns The button, then its panel.
 * @throws While `applied` is above 0 without `appliedLabel`.
 */
export default function renderFilterButton({
  id,
  label,
  condition,
  applied = 0,
  appliedLabel,
  content,
  isOpen = false,
  panelControl,
  disabled = false,
  scripted,
  onToggle,
}: {
  readonly id: string;
  readonly label: string;
  readonly condition?: Condition | undefined;
  /** How many values the filter holds, and that in words. */
  readonly applied?: number | undefined;
  readonly appliedLabel?: string | undefined;
  readonly content: unknown;
  /** Whether the panel shows, as its host last heard. */
  readonly isOpen?: boolean | undefined;
  /** The id the focus functions find the panel by. */
  readonly panelControl?: string | undefined;
  /** The button's disabled face: the panel does not open. */
  readonly disabled?: boolean | undefined;
  readonly scripted: boolean;
  /** The panel opened or closed, by the platform. */
  readonly onToggle?: ((open: boolean) => void) | undefined;
}): TemplateResult {
  const isApplied = applied > 0;
  if (isApplied && !appliedLabel) {
    throw new Error(
      "a filter button takes its applied count in words while any applies",
    );
  }
  const triggerId = `${id}-trigger`;
  // An id may hold characters a CSS identifier cannot.
  const anchorName = `--${id.replace(/[^\w-]/g, "_")}`;
  return html`<button
      type="button"
      id=${triggerId}
      class=${`ds button tertiary ${componentCssClassName}`}
      popovertarget=${id}
      style=${`anchor-name: ${anchorName}`}
      aria-haspopup=${scripted ? "dialog" : nothing}
      aria-expanded=${scripted ? String(isOpen) : nothing}
      aria-controls=${scripted ? id : nothing}
      ?disabled=${disabled}
      ><span class="label"
        >${
          // While applied, one hidden span carries the whole name, so no
          // browser spaces its comma apart.
          isApplied ? html`<span aria-hidden="true">${label}</span>` : label
        }${
          isApplied && condition !== undefined
            ? renderConditionMark(condition)
            : nothing
        }${
          isApplied
            ? html`${renderAssistiveText(
                `${label}, ${appliedLabel}`,
              )}${renderBadge(applied, appliedLabel ?? "")}`
            : nothing
        }<span class="chevron">${renderIcon("chevron-down")}</span></span
      ></button
    ><div
      id=${id}
      data-control=${panelControl ?? nothing}
      popover="auto"
      tabindex="-1"
      class=${`${panelCssClassName} surface`}
      style=${`position-anchor: ${anchorName}`}
      role=${scripted ? "dialog" : nothing}
      aria-labelledby=${scripted ? triggerId : nothing}
      @beforetoggle=${(event: ToggleEvent) => {
        // Safari does not focus a button on click, so the browser's own
        // focus return can land on the page: whether focus was inside is
        // noted before the panel closes.
        const panel = event.currentTarget as HTMLElement;
        if (event.target !== panel || event.newState !== "closed") return;
        const active = readActive(panel);
        if (active !== null && panel.contains(active)) hadFocus.add(panel);
      }}
      @toggle=${(event: ToggleEvent) => {
        const panel = event.currentTarget as HTMLElement;
        // A popover nested in the panel reports its own toggles.
        if (event.target !== panel) return;
        const opened = event.newState === "open";
        onToggle?.(opened);
        if (opened) {
          focusFirstControl(panel);
          return;
        }
        if (!hadFocus.delete(panel)) return;
        // The press that closed the panel can have moved focus on already.
        const active = readActive(panel);
        if (active === null || panel.contains(active)) {
          (panel.previousElementSibling as HTMLElement | null)?.focus();
        }
      }}
      >${content}</div
    >`;
}
