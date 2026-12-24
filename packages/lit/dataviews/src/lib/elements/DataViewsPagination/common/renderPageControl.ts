import { isPlainClick } from "@canonical/dataviews-core/bindings";
import { html, type TemplateResult } from "lit";
import renderIcon from "../../../common/templates/renderIcon.js";
import renderIconButton from "../../../common/templates/renderIconButton.js";

const componentCssClassName = "ds page-control";

/**
 * One way to another page: a link where the page is reachable and has an
 * address, an icon button otherwise. The link stays a link once scripts run,
 * and a plain click on it moves the window in place; a button with no
 * address is hidden until scripts run.
 *
 * @param props - The way's name among the four, its icon and words, where it
 * leads, and what moves the window there.
 * @returns The control.
 */
export default function renderPageControl({
  name,
  icon,
  label,
  destination,
  reachable,
  onNavigate,
}: {
  readonly name: string;
  readonly icon: string;
  readonly label: string;
  readonly destination: string | null;
  readonly reachable: boolean;
  readonly onNavigate: () => void;
}): TemplateResult {
  if (reachable && destination !== null) {
    // The icon names the link.
    return html`<a
      class=${`${componentCssClassName} ${name}`}
      href=${destination}
      @click=${(event: MouseEvent) => {
        if (isPlainClick(event)) {
          event.preventDefault();
          onNavigate();
        }
      }}
    ><span class="icon">${renderIcon(icon, { label })}</span></a>`;
  }
  return renderIconButton({
    icon,
    label,
    className: [destination === null && "scripted", name]
      .filter(Boolean)
      .join(" "),
    disabled: !reachable,
    onClick: onNavigate,
  });
}
