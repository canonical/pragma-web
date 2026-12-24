import type { within } from "storybook/test";

/**
 * Find the one button reading `label`, hidden or not: a control the
 * stylesheet hides while scripts run is still in the markup.
 *
 * @param canvas - The story's canvas.
 * @param label - The button's text.
 * @returns The button.
 * @throws Unless exactly one button reads `label`.
 */
export default function getHiddenButton(
  canvas: ReturnType<typeof within>,
  label: string,
): HTMLButtonElement {
  const found = canvas
    .getAllByRole("button", { hidden: true })
    .filter(
      (button: HTMLElement): button is HTMLButtonElement =>
        button instanceof HTMLButtonElement && button.textContent === label,
    );
  const [button] = found;
  if (button === undefined || found.length > 1) {
    throw new Error(
      `Expected one button reading "${label}", found ${found.length}`,
    );
  }
  return button;
}
