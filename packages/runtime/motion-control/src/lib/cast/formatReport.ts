import measureScene from "./measureScene.js";
import type { CheckResult, Scene } from "./types.js";

/**
 * Writes the outcome of a check as lines to print: each warning, each error, then one line that counts.
 *
 * @param casts - The scenes that were checked.
 * @param result - What the check found.
 * @param namesChecked - Whether frame names were checked; the last line says so when they were not.
 * @returns The lines, in the order to print them.
 */
export default function formatReport(
  casts: unknown,
  result: CheckResult,
  namesChecked: boolean,
): string[] {
  const scenes = Array.isArray(casts) ? casts : [];
  const seconds =
    scenes.reduce(
      (sum, scene) =>
        sum +
        (Array.isArray(scene?.steps) && result.errors.length === 0
          ? measureScene(scene as Scene)
          : 0),
      0,
    ) / 1000;
  return [
    ...result.warnings.map((line) => `warning  ${line}`),
    ...result.errors.map((line) => `error    ${line}`),
    `${scenes.length} scenes${result.errors.length === 0 ? `, ${seconds.toFixed(1)} s in all` : ""}: ${result.errors.length} errors, ${result.warnings.length} warnings${namesChecked ? "" : " (frame names not checked: pass --frames)"}`,
  ];
}
