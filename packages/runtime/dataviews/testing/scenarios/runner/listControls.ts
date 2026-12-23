import type { CaseControl } from "../cases/index.js";
import type { ScenarioDriver } from "../types.js";
import isInState from "./isInState.js";
import readPlainText from "./readPlainText.js";
import type { ListedControl } from "./types.js";

/** The roles whose name may go on after the case's: with a count, say. */
const NAMED_BY_START: readonly string[] = ["option", "checkbox"];

/**
 * List the controls on the page that a case names, in the states it says:
 * those of the whole name, else those whose name starts with it.
 */
export default function listControls(
  driver: ScenarioDriver,
  [role, name, states = {}]: CaseControl,
): readonly ListedControl[] {
  const listed = driver
    .list(role)
    .filter((control) =>
      Object.entries(states).every(([state, value]) =>
        isInState(control, state, value),
      ),
    );
  if (name === null) return listed;
  // Platforms differ on the space a name has between two inline elements.
  const fold = (text: string): string =>
    readPlainText(text).replaceAll(", ", ",");
  const wanted = fold(name);
  const readName = (control: ListedControl): string => fold(control.name ?? "");
  const named = listed.filter((control) => readName(control) === wanted);
  if (named.length > 0 || !NAMED_BY_START.includes(role)) return named;
  return listed.filter((control) => readName(control).startsWith(wanted));
}
