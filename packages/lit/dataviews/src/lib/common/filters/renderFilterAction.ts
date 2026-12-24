import { html, nothing, type TemplateResult } from "lit";
import renderButton from "../templates/renderButton.js";
import type { FilterAction } from "./types.js";

/**
 * A control that is a link before scripts run and a button after. Both carry
 * the control's id, so the focus a link had is found again on its button.
 *
 * @param props - The action, what runs it, and the class its sheet styles.
 * @returns The button once scripts run; before, the link, or nothing where
 * it leads nowhere.
 */
export default function renderFilterAction({
  action: { id, label, href },
  className,
  scripted,
  onChoose,
}: {
  readonly action: FilterAction;
  readonly className: string;
  readonly scripted: boolean;
  readonly onChoose: (id: string) => void;
}): TemplateResult | typeof nothing {
  if (scripted) {
    return renderButton({
      importance: "tertiary",
      className,
      control: id,
      label,
      onClick: () => onChoose(id),
    });
  }
  return href === null
    ? nothing
    : html`<a class=${className} href=${href} data-control=${id}>${label}</a>`;
}
