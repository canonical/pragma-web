/**
 * Returns the CSS class that applies a modifier value.
 *
 * Modifier values are the snake-case segment of their IRI (`in_progress`), and
 * the classes the design tokens emit are the same name in kebab case
 * (`in-progress`). Components keep the snake-case value in their props and
 * convert it here, where it becomes a class.
 *
 * @param value - A modifier value, such as a `ModifierFamily<"lifecycle">`
 * @returns The class name, or `undefined` when no value is given
 *
 * @example
 * modifierClass("in_progress"); // "in-progress"
 * modifierClass("warning"); // "warning"
 * modifierClass(undefined); // undefined
 */
export default function modifierClass(
  value: string | undefined,
): string | undefined {
  return value?.replaceAll("_", "-");
}
