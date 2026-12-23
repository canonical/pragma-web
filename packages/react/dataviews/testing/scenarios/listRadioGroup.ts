/**
 * List the radios an arrow goes through from one, itself included: the
 * enabled ones of its tree and its form with the same name. A radio without
 * a name is in no group.
 */
export default function listRadioGroup(
  radio: HTMLInputElement,
): readonly HTMLInputElement[] {
  const root = radio.getRootNode();
  if (
    radio.name === "" ||
    !(root instanceof Document || root instanceof ShadowRoot)
  ) {
    return [];
  }
  return Array.from(
    root.querySelectorAll<HTMLInputElement>("[type=radio]:enabled"),
  ).filter(({ name, form }) => name === radio.name && form === radio.form);
}
