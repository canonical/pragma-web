import { spellWireKey, spellWireValues } from "../wire/index.js";
import phraseControl from "./phraseControl.js";
import presentFurther from "./presentFurther.js";
import spellCount from "./spellCount.js";
import type { FieldOf, FiltersScene, PresentedControls } from "./types.js";

/** Any record, those with a value, and those without, each with its message. */
const CHOICES = Object.freeze([
  { key: "any", asked: null, message: "presenceAny" },
  { key: "set", asked: true, message: "presenceSet" },
  { key: "unset", asked: false, message: "presenceUnset" },
] as const);

/**
 * A presence field as three radios. Where the source no longer offers it, it
 * shows while it stands, or while focus is inside, so arrow keys that pass
 * over Any keep their place. Pure.
 *
 * @param scene - The field, its record, its facet and the words.
 * @returns The radios, and what each does.
 */
export default function presentPresence(
  scene: FiltersScene<FieldOf<"presence">>,
): PresentedControls {
  const { definition, facet, messages } = scene;
  const { field } = definition;
  const handle = scene.findHandle<boolean>("isSet");
  const applied = handle.applied.get();
  const held = applied.kind === "value" ? applied.value : null;
  const isDeclared = scene.offered.includes("isSet");
  if (!isDeclared && held === null && !scene.isHeld) {
    return { controls: [], acts: [] };
  }
  const choices = CHOICES.map(({ key, asked, message }) => ({
    readOperands: () => (asked === null ? null : [asked]),
    shown: {
      id: `${field}:isSet:${key}`,
      label: messages[message],
      value:
        asked === null
          ? ""
          : spellWireValues({
              field,
              operator: "isSet",
              operands: [asked],
            }).join(""),
      checked: held === asked,
      disabled: !isDeclared && asked !== null && asked !== held,
      count:
        asked === true && facet?.kind === "values"
          ? spellCount(
              facet.values.find(({ value }) => value === true)?.count,
              messages,
            )
          : null,
    },
  }));
  const { further, acts } = presentFurther(scene, "isSet");
  return {
    controls: [
      {
        kind: "presence",
        id: `${field}:isSet`,
        label: phraseControl(scene, "isSet"),
        name: scene.hasHref ? spellWireKey(field, "isSet") : null,
        choices: choices.map(({ shown }) => shown),
        further,
      },
    ],
    acts: [
      ...choices
        .filter(({ shown }) => !shown.disabled)
        .map(
          ({ readOperands, shown }) =>
            ({
              id: shown.id,
              kind: "set",
              handle,
              readOperands,
              focus: null,
            }) as const,
        ),
      ...acts,
    ],
  };
}
