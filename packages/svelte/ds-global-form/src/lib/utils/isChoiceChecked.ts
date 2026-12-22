/**
 * Tells whether an option is selected in a choice group's value.
 * @note Pure.
 */
export default function isChoiceChecked<Value extends string = string>(
  current: Value | readonly (Value | undefined)[] | undefined,
  optionValue: Value,
  isMultiple: boolean,
): boolean {
  return isMultiple
    ? Array.isArray(current) && current.includes(optionValue)
    : current === optionValue;
}
