import type { TemplateResult } from "lit";
import renderButton from "../templates/renderButton.js";

/**
 * The submit button of a GET form, as the design system's secondary Button:
 * the way to apply a form before scripts run, which its stylesheet hides
 * once they do.
 *
 * @param label - The button's words.
 * @returns The button.
 */
export default function renderSubmit(label: string): TemplateResult {
  return renderButton({
    type: "submit",
    importance: "secondary",
    className: "submit",
    label,
  });
}
