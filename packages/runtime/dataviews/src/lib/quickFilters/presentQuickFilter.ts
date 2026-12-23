import { readAppliedCount } from "../clauses/index.js";
import listPanelFields from "./listPanelFields.js";
import presentChoices from "./presentChoices.js";
import presentInputs from "./presentInputs.js";
import presentPresence from "./presentPresence.js";
import presentWords from "./presentWords.js";
import type {
  FilterScene,
  ListedFilter,
  PresentedQuickFilter,
} from "./types.js";

/**
 * One quick filter as data: what applies on its field, and its words or its
 * panel by the field's kind. Pure.
 *
 * @param scene - The filter, its conjuncts, its facet and the words.
 * @param arrangement - Words, or a button with a panel.
 * @returns The filter, and what each of its controls does.
 */
export default function presentQuickFilter(
  scene: FilterScene,
  arrangement: ListedFilter["arrangement"],
): PresentedQuickFilter {
  const { definition, conjuncts, label, messages } = scene;
  const { field } = definition;
  const { count, condition } = readAppliedCount(conjuncts);
  const base = {
    field,
    label,
    applied: count,
    appliedLabel:
      count === 0 ? null : messages.appliedCount({ count, condition }),
    condition: condition ?? null,
  };
  if (arrangement === "words" && definition.kind === "choices") {
    const { words, controls } = presentWords({ ...scene, definition });
    return { filter: { ...base, ...words }, controls };
  }
  const button = {
    ...base,
    arrangement: "button",
    hidden: listPanelFields(scene),
    panelId: `${field}:panel`,
  } as const;
  switch (definition.kind) {
    case "choices": {
      const { words, controls } = presentChoices({ ...scene, definition });
      return { filter: { ...button, ...words }, controls };
    }
    case "presence": {
      const { words, controls } = presentPresence({ ...scene, definition });
      return { filter: { ...button, ...words }, controls };
    }
    default: {
      const { words, controls } = presentInputs({ ...scene, definition });
      return { filter: { ...button, ...words }, controls };
    }
  }
}
