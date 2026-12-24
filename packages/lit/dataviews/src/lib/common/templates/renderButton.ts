import { html, nothing, type TemplateResult } from "lit";
import renderIcon from "./renderIcon.js";

const componentCssClassName = "ds button";

/**
 * The design system's Button, as markup: a label, an icon, or both, on one
 * of its three faces.
 *
 * @param props - The face, the words and what the button does. `control` is
 * the id the focus functions find it by; `attributes` are any others it
 * carries, such as those of an invoker, by name. `pressed` makes it a toggle,
 * and says which way it stands.
 * @returns The button.
 */
export default function renderButton({
  importance,
  label,
  icon,
  ariaLabel,
  pressed,
  className,
  type = "button",
  control,
  disabled = false,
  form,
  commandFor,
  command,
  onClick,
  onMouseDown,
}: {
  readonly importance: "primary" | "secondary" | "tertiary";
  readonly label?: unknown;
  readonly icon?: string | undefined;
  readonly ariaLabel?: string | undefined;
  readonly pressed?: boolean | undefined;
  readonly className?: string | undefined;
  readonly type?: "button" | "submit";
  readonly control?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly form?: string | undefined;
  readonly commandFor?: string | undefined;
  readonly command?: string | undefined;
  readonly onClick?: ((event: MouseEvent) => void) | undefined;
  readonly onMouseDown?: ((event: MouseEvent) => void) | undefined;
}): TemplateResult {
  return html`<button
    type=${type}
    class=${[componentCssClassName, importance, className]
      .filter(Boolean)
      .join(" ")}
    data-control=${control ?? nothing}
    form=${form ?? nothing}
    commandfor=${commandFor ?? nothing}
    command=${command ?? nothing}
    aria-label=${ariaLabel ?? nothing}
    aria-pressed=${pressed === undefined ? nothing : String(pressed)}
    ?disabled=${disabled}
    @click=${onClick}
    @mousedown=${onMouseDown}
    >${
      icon === undefined
        ? nothing
        : html`<span class="icon">${renderIcon(icon)}</span>`
    }${
      label === undefined ? nothing : html`<span class="label">${label}</span>`
    }</button
  >`;
}
