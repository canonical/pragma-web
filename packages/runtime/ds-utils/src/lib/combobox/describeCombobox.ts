import type {
  ComboboxAttributes,
  ComboboxList,
  ComboboxState,
  ListOption,
} from "./types.js";

/**
 * Describe a combobox to assistive technology.
 *
 * The text field reads as expanded, and names the list it controls, only while
 * there are options to show. An option that is disabled or has left the list is
 * never the active one.
 *
 * @param state - Whether the list is open, and the option it points at
 * @param list - The options as drawn, and those that read as selected
 * @param listId - The id of the list's element, unique in the document. The
 *   ids of the options' elements are made from it.
 * @returns The attributes of the field, of the list and of each option
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export default function describeCombobox(
  { isOpen, activeId }: ComboboxState,
  { options, selected, isMultiple }: ComboboxList,
  listId: string,
): ComboboxAttributes {
  // An option's id may hold spaces, which an element's id may not.
  const formatElementId = (id: string): string =>
    `${listId}-${encodeURIComponent(id)}`;
  const isActive = ({ id, disabled }: ListOption): boolean =>
    id === activeId && !disabled;
  const isShown = isOpen && options.length > 0;
  const active = options.find(isActive);

  return {
    input: {
      role: "combobox",
      "aria-autocomplete": "list",
      "aria-expanded": isShown,
      "aria-controls": isShown ? listId : undefined,
      "aria-activedescendant": active && formatElementId(active.id),
    },
    list: {
      id: listId,
      role: "listbox",
      "aria-multiselectable": isMultiple || undefined,
    },
    readOption: (option) => ({
      id: formatElementId(option.id),
      role: "option",
      "aria-selected":
        selected?.has(option.id) ??
        (!isMultiple && !option.isAction && isActive(option)),
      "aria-disabled": option.disabled || undefined,
    }),
  };
}
