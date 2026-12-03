import { STATE_MARKS } from "./constants.js";

/**
 * Writes, for every style rule that depends on a pointer or on focus, a twin that depends on the mark the player
 * sets instead: `a:hover` becomes `a[data-mo-hover]`.
 *
 * A rule is taken whole, with whatever it nests or wraps, so a rule inside a media query keeps its query. The
 * twin stands beside the rule it came from and changes nothing on a page where no mark is set.
 *
 * @param rules - The text of the page's top-level style rules.
 * @returns A stylesheet of the twins, empty when no rule depends on a state.
 */
export default function mirrorStates(rules: string[]): string {
  const names = Object.keys(STATE_MARKS)
    // The longest name first, so `:focus` does not take the start of `:focus-visible`.
    .sort((one, other) => other.length - one.length)
    .join("|");
  const state = new RegExp(`:(${names})(?![\\w-])`, "g");
  return rules
    .filter((rule) => rule.search(state) >= 0)
    .map((rule) =>
      rule.replace(
        state,
        (_, name: keyof typeof STATE_MARKS) => `[${STATE_MARKS[name]}]`,
      ),
    )
    .join("\n");
}
