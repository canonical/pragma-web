import { useCombobox } from "@canonical/react-hooks";
import type { ReactElement } from "react";
import {
  ComboboxPopover,
  type ComboboxPopoverProps,
  findSelectedEntryIds,
  listComboboxEntries,
  toggleOptionSelection,
} from "../lib/subcomponent/ComboboxPopover/index.js";

export type ComboboxPopoverHostProps = Omit<ComboboxPopoverProps, "combobox">;

/** Draws a ComboboxPopover under the text field it needs. */
export default function ComboboxPopoverHost(
  props: ComboboxPopoverHostProps,
): ReactElement {
  const {
    items,
    multiple = false,
    selectedValues = [],
    onSelectedValuesChange,
  } = props;
  const entries = listComboboxEntries(items);
  const combobox = useCombobox(
    entries,
    ({ option }) =>
      onSelectedValuesChange?.(
        toggleOptionSelection(selectedValues, option.value, multiple),
      ),
    {
      selected: findSelectedEntryIds(entries, selectedValues),
      isMultiple: multiple,
    },
  );
  return (
    <>
      <input {...combobox.getInputProps({ "aria-label": "Options" })} />
      <ComboboxPopover {...props} combobox={combobox} />
    </>
  );
}
