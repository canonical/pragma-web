import { FOCUSABLE } from "./constants.js";
import listFlat from "./listFlat.js";

const canFocus = (element: Element): element is HTMLElement =>
  element.matches(FOCUSABLE) && !element.matches(":disabled");

/** What carries an id if it takes focus itself, else a control inside it. */
const findWithin = (holder: Element): HTMLElement | undefined => {
  if (canFocus(holder)) return holder;
  const inside = [...listFlat(holder)].filter(canFocus);
  // A binding can take some of its controls out of the Tab order.
  return inside.find(({ tabIndex }) => tabIndex >= 0) ?? inside.at(0);
};

/**
 * The first control that can take focus among those these ids name, in the
 * order of the ids: what carries the id as `data-control`, or the first
 * control inside it that Tab reaches, or else that a script can focus.
 *
 * @note Impure: reads the part's elements.
 */
export default function findControl(
  part: Element,
  ids: readonly string[],
): HTMLElement | undefined {
  // Compared by value: an id made from a field's name can hold any character.
  const all = [part, ...listFlat(part)];
  return ids
    .flatMap((id) =>
      all.filter((element) => element.getAttribute("data-control") === id),
    )
    .map(findWithin)
    .find((control) => control !== undefined);
}
