import { useId, useMemo } from "react";

/**
 * Generates ARIA properties for a specific option in a choice-style field.
 * Pure (no react-hook-form) — lives in the presentational tier so option-group
 * inputs (Choices, RichChoices) can use it standalone. The field description
 * describes the whole group, so it is referenced from the group's fieldset
 * instead. An option that renders its own description references `description.id`
 * from its input itself, so the id never points at a missing element.
 * @param {string} name - The base name of the input field.
 * @param {string} optionValue - The value of the specific option.
 * @returns An object containing ARIA attributes for the option.
 */
const useOptionAriaProps = (name: string, optionValue: string) => {
  const uniqueId = useId();
  const props = useMemo(() => {
    const baseId = `${uniqueId}-${name}`;
    const optionBaseId = `${baseId}-${optionValue}`;
    const optionLabelId = `${optionBaseId}-label`;
    const descriptionId = `${optionBaseId}-description`;

    return {
      input: {
        id: optionBaseId,
        "aria-labelledby": optionLabelId,
      },
      label: {
        id: optionLabelId,
        htmlFor: optionBaseId,
      },
      description: {
        id: descriptionId,
      },
    };
  }, [name, optionValue, uniqueId]);
  return props;
};

export default useOptionAriaProps;
