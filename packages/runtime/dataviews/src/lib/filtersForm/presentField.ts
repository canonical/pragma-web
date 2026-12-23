import presentBounds from "./presentBounds.js";
import presentPresence from "./presentPresence.js";
import presentSets from "./presentSets.js";
import presentTexts from "./presentTexts.js";
import type { FiltersScene, PresentedControls } from "./types.js";

/**
 * One field's controls, by its kind. Pure.
 *
 * @param scene - The field, its records, its facet and the words.
 * @returns The controls, and what each part of them does.
 */
export default function presentField(scene: FiltersScene): PresentedControls {
  const { definition } = scene;
  switch (definition.kind) {
    case "choices":
      return presentSets({ ...scene, definition });
    case "presence":
      return presentPresence({ ...scene, definition });
    case "number":
    case "date":
      return presentBounds({ ...scene, definition });
    case "text":
      return presentTexts({ ...scene, definition });
  }
}
