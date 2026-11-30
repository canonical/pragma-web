import { CheckboxInput } from "@canonical/react-ds-global-form";
import { type ReactElement, useContext } from "react";
import { MessagesContext } from "../../../../../../../common/index.js";
import { useIsHydrated } from "../../../../../../../hooks/index.js";
import type { SelectionCellProps } from "./types.js";

const componentCssClassName = "ds data-table-selection-cell";

/**
 * One row's selection checkbox: the design system's checkbox backed by the
 * provider's selection, named after the record rather than its position,
 * by the name its row works out.
 *
 * @implements ds:apps.subcomponent.data_table-selection_cell
 */
export default function SelectionCell<TRow extends object>({
  provider,
  channels,
  selected,
  name,
  className,
  ...rest
}: SelectionCellProps<TRow>): ReactElement {
  const messages = useContext(MessagesContext);
  // Selection works once scripts run: until then the box draws disabled.
  const hydrated = useIsHydrated();
  return (
    <td
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <CheckboxInput
        checked={selected}
        disabled={!hydrated}
        aria-label={messages.selectRow(name)}
        onChange={() => {
          provider.store.visit.selection.toggle(channels.id);
        }}
      />
    </td>
  );
}
