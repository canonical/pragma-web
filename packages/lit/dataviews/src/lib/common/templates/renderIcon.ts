import { html, nothing, type TemplateResult } from "lit";

const componentCssClassName = "ds icon";

/** Where the design system's icons are served from, as its Icon reads them. */
const ROOT_PATH = "/icons";

/**
 * The design system's Icon, as markup: one icon of its set. With a
 * label it is an image of that name; without, it is hidden from assistive
 * technology, and what holds it carries the name.
 *
 * @param icon - The icon's name in the set.
 * @param options - `label` names the icon; `className` adds to its classes.
 * @returns The icon.
 */
export default function renderIcon(
  icon: string,
  {
    label,
    className,
  }: {
    readonly label?: string | undefined;
    readonly className?: string | undefined;
  } = {},
): TemplateResult {
  return html`<svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    class=${[componentCssClassName, className].filter(Boolean).join(" ")}
    role=${label === undefined ? nothing : "img"}
    aria-hidden=${label === undefined ? "true" : nothing}
    aria-label=${label ?? nothing}
  ><use href=${`${ROOT_PATH}/${icon}.svg#${icon}`}></use></svg>`;
}
