import { html, nothing, type TemplateResult } from "lit";
import renderIcon from "./renderIcon.js";

const componentCssClassName = "ds button tertiary ds icon-button";

/**
 * A private copy of the design system's IconButton, which is not released
 * yet: its tertiary Button with one icon and no visible label, as markup.
 *
 * @param props - The icon, the button's name, and what it does. `control` is
 * the id the focus functions find it by; `attributes` are those of a button
 * that opens something.
 * @returns The button.
 */
export default function renderIconButton({
  icon,
  label,
  labelledBy,
  describedBy,
  className,
  disabled = false,
  control,
  id,
  popoverTarget,
  hasPopup,
  expanded,
  controls,
  anchorName,
  onClick,
  onKeyDown,
}: {
  readonly icon: string;
  readonly label?: string | undefined;
  readonly labelledBy?: string | undefined;
  readonly describedBy?: string | undefined;
  readonly className?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly control?: string | undefined;
  readonly id?: string | undefined;
  readonly popoverTarget?: string | undefined;
  readonly hasPopup?: string | undefined;
  readonly expanded?: boolean | undefined;
  readonly controls?: string | undefined;
  readonly anchorName?: string | undefined;
  readonly onClick?: ((event: MouseEvent) => void) | undefined;
  readonly onKeyDown?: ((event: KeyboardEvent) => void) | undefined;
}): TemplateResult {
  return html`<button
    type="button"
    id=${id ?? nothing}
    class=${[componentCssClassName, className].filter(Boolean).join(" ")}
    style=${anchorName === undefined ? nothing : `anchor-name: ${anchorName}`}
    data-control=${control ?? nothing}
    popovertarget=${popoverTarget ?? nothing}
    aria-label=${label ?? nothing}
    aria-labelledby=${labelledBy ?? nothing}
    aria-describedby=${describedBy ?? nothing}
    aria-haspopup=${hasPopup ?? nothing}
    aria-expanded=${expanded === undefined ? nothing : String(expanded)}
    aria-controls=${controls ?? nothing}
    ?disabled=${disabled}
    @click=${onClick}
    @keydown=${onKeyDown}
  ><span class="icon">${renderIcon(icon)}</span></button>`;
}
