import type { ReactElement } from "react";
import {
  ComboboxPopover,
  type ComboboxPopoverProps,
  useComboboxEntries,
} from "../lib/subcomponent/ComboboxPopover/index.js";

export type ComboboxPopoverHostProps = Omit<
  ComboboxPopoverProps,
  "combobox" | "foldedGroups"
>;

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
  const { combobox, foldedGroups } = useComboboxEntries(
    items,
    selectedValues,
    (values) => onSelectedValuesChange?.(values),
    { multiple },
  );
  return (
    <>
      <input {...combobox.getInputProps({ "aria-label": "Options" })} />
      <ComboboxPopover
        {...props}
        combobox={combobox}
        foldedGroups={foldedGroups}
      />
    </>
  );
}
