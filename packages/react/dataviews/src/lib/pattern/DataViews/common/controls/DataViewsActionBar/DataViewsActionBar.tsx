import type { SelectionState } from "@canonical/dataviews-core/bindings";
import { TooltipEngine } from "@canonical/react-ds-global";
import { type FocusEvent, type ReactElement, useCallback, useRef } from "react";
import { IconButtonStandIn } from "../../../../../common/IconButtonStandIn/index.js";
import { useDataViewsValue, useMergedRef } from "../../../../../hooks/index.js";
import { useDataViewsRoot } from "../../../hooks/index.js";
import type { DataViewsActionBarProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsActionBar/styles.css";

/**
 * `contrasted` is the design system's contrasted surface: it sets the
 * surface channel the stylesheet reads, so the bar needs no colour of its
 * own.
 */
const componentCssClassName = "ds data-table-action-bar contrasted";

/** How many rows are selected, across pages. */
const countSelected = ({ ids }: SelectionState): number => ids.size;

/**
 * When one or more records are selected, the action bar appears at the bottom
 * of the view, with the bulk actions defined for that view and a deselect
 * button on the far right. It also shows the number of selected items, such as
 * "5 items selected". Use it to delete, export or tag several records at once.
 *
 * Reads the root's selection across pages, and hands the focus back to where it
 * came from when it leaves.
 *
 * @note Impure: hands the focus back as the bar's ref is released.
 *
 * `import { DataViewsActionBar } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.subcomponent.data_table-action_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsActionBar({
  label,
  indicator,
  children,
  className,
  onFocus,
  ref,
  ...rest
}: DataViewsActionBarProps): ReactElement | null {
  const { provider, messages, names } = useDataViewsRoot("DataViewsActionBar");
  const { noun } = names;
  const count = useDataViewsValue(provider.store.selection.state, {
    select: countSelected,
  });

  // Where focus entered the bar from. React releases the bar's ref before
  // it removes the bar, so a bar leaving with the focus inside it can still
  // find the focus there and hand it back.
  const origin = useRef<HTMLElement | null>(null);
  const returnFocus = useCallback(
    (bar: HTMLFieldSetElement) => () => {
      if (
        bar.contains(bar.ownerDocument.activeElement) &&
        origin.current?.isConnected
      ) {
        origin.current.focus();
      }
    },
    [],
  );
  // The bar's root is its own, so a caller's ref is merged onto it rather
  // than dropped: the focus goes back first, then the caller's ref is
  // released.
  const attach = useMergedRef(returnFocus, { ref });

  const handleFocus = (event: FocusEvent<HTMLFieldSetElement>): void => {
    const from = event.relatedTarget;
    if (!event.currentTarget.contains(from)) {
      origin.current = from instanceof HTMLElement ? from : null;
    }
    onFocus?.(event);
  };

  if (count === 0) {
    return null;
  }
  return (
    <fieldset
      {...rest}
      ref={attach}
      aria-label={label ?? messages.actionBar}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      onFocus={handleFocus}
    >
      {indicator === undefined ? (
        <span role="status" className="indicator">
          {messages.rowsSelected({ count, noun })}
        </span>
      ) : (
        indicator
      )}
      {children}
      <TooltipEngine Message={messages.clearSelection({ count, noun })}>
        <IconButtonStandIn
          type="button"
          importance="tertiary"
          icon="close"
          className="deselect"
          aria-label={messages.clearSelection({ count, noun })}
          onClick={() => {
            provider.store.selection.clear();
          }}
        />
      </TooltipEngine>
    </fieldset>
  );
}
