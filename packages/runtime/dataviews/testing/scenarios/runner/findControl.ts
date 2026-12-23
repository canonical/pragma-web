import type { CaseControl } from "../cases/index.js";
import type { ScenarioDriver } from "../types.js";
import listControls from "./listControls.js";
import type { ListedControl } from "./types.js";

/**
 * Find the first control on the page that a case names, in the states it
 * says; undefined where there is none.
 */
export default function findControl(
  driver: ScenarioDriver,
  control: CaseControl,
): ListedControl | undefined {
  return listControls(driver, control).at(0);
}
