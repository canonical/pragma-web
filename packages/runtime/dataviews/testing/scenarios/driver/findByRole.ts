import { isInaccessible, within } from "@testing-library/dom";
import { assertInvariant } from "../../../src/lib/assertion/index.js";
import isDrawn from "./isDrawn.js";
import listRoots from "./listRoots.js";
import readFlatText from "./readFlatText.js";
import type { FoundElement } from "./types.js";

/** The elements the queries know no role for, found by their own name. */
const UNMAPPED: readonly string[] = ["summary", "search"];

/**
 * Find every element with a role that assistive technology reaches, with its
 * name and its description. A disclosure's `summary` and the `search`
 * landmark are found under those words.
 */
export default function findByRole(
  container: HTMLElement,
  role: string,
): readonly FoundElement[] {
  return listRoots(container).flatMap((root) => {
    if (UNMAPPED.includes(role)) {
      return Array.from(
        root.querySelectorAll<HTMLElement>(role),
        (element) => ({
          element,
          name:
            element.getAttribute("aria-label") ??
            (role === "summary" ? readFlatText(element) : ""),
          description: "",
        }),
      ).filter(({ element }) => isDrawn(element) && !isInaccessible(element));
    }
    // Both filled for every element the query keeps.
    const names = new Map<Element | null, string>();
    const descriptions = new Map<Element | null, string>();
    // The queries read only what a shadow root has too; their types ask for
    // an element.
    return within(root as HTMLElement)
      .queryAllByRole(role, {
        name: (name, element) => names.set(element, name) === names,
        description: (text, element) =>
          descriptions.set(element, text) === descriptions,
      })
      .filter(isDrawn)
      .map((element) => ({
        element,
        name: assertInvariant(names.get(element), "a name was read"),
        description: assertInvariant(
          descriptions.get(element),
          "a description was read",
        ),
      }));
  });
}
