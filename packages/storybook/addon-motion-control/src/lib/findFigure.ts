import { assertPresent } from "@canonical/motion-control/dom";

/**
 * Finds what a scene is drawn in: the figure round its screen, or, for a figure of another shape, what holds
 * the screen. It is what a recording shows and what carries the marks of a pose.
 *
 * @param screen - The element that holds the scene's frames.
 * @returns The figure.
 * @throws When the screen is in no figure and nothing holds it.
 */
export default function findFigure(screen: Element): HTMLElement {
  return (
    screen.closest<HTMLElement>("figure") ??
    assertPresent(screen.parentElement, "what holds the screen")
  );
}
