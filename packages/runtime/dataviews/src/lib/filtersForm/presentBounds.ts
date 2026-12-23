import presentInput from "./presentInput.js";
import type { FieldOf, FiltersScene, PresentedControls } from "./types.js";

/** Each bound, the end of the range it reads, and the words that say it. */
const BOUNDS = Object.freeze([
  { operator: "gte", end: "min", message: "filterLowest" },
  { operator: "lte", end: "max", message: "filterHighest" },
] as const);

/** The native field a bound is typed in, with the schema's own limits. */
const readNativeField = (definition: FieldOf<"number" | "date">) => {
  if (definition.kind === "date") {
    return { type: "date", min: null, max: null } as const;
  }
  // With units, plain text: `16 GiB` can be typed, and the schema reads it.
  if (definition.units !== undefined) {
    return { type: "text", min: null, max: null } as const;
  }
  return {
    type: "number",
    min: definition.min ?? null,
    max: definition.max ?? null,
  } as const;
};

/**
 * A number's or a date's bounds, each an input of its own, while it is
 * offered or stands. Pure.
 *
 * @param scene - The field, its records, its facet and the words.
 * @returns The bounds, and what each control does.
 */
export default function presentBounds(
  scene: FiltersScene<FieldOf<"number" | "date">>,
): PresentedControls {
  const { definition, facet, messages, offered } = scene;
  const bounds = BOUNDS.filter(
    ({ operator }) =>
      offered.includes(operator) ||
      scene.findHandle(operator).applied.get().kind === "value",
  ).map(({ operator, end, message }) => {
    const { shown, acts } = presentInput(scene, {
      id: `${definition.field}:${operator}`,
      operator,
      leavesWhenCleared: !offered.includes(operator) || scene.isShownByOne,
    });
    const reached = facet?.kind === "range" ? facet[end] : null;
    return {
      acts,
      control: {
        ...shown,
        ...readNativeField(definition),
        kind: definition.kind,
        hint: reached === null ? null : messages[message](String(reached)),
      },
    };
  });
  return {
    controls: bounds.map(({ control }) => control),
    acts: bounds.flatMap(({ acts }) => acts),
  };
}
