/**
 * Computes a choice group's next value after one option is checked or
 * unchecked: the option's value for a radio group, or the selection with the
 * option added or removed for a checkbox group.
 * @note Pure.
 */
export default function toggleChoice<Value extends string = string>(
  current: Value | readonly (Value | undefined)[] | undefined,
  optionValue: Value,
  checked: boolean,
  isMultiple: boolean,
): Value | readonly (Value | undefined)[] | undefined {
  if (!isMultiple) return checked ? optionValue : current;
  const selected = Array.isArray(current) ? current : [];
  const without = selected.filter((item) => item !== optionValue);
  return checked ? [...without, optionValue] : without;
}
