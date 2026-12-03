import type { QueryState } from "@canonical/dataviews-core";
import { Badge, Button } from "@canonical/react-ds-global";
import { type MouseEvent, type ReactElement, useState } from "react";
import { useDataViewsValue } from "../../../../../../../hooks/index.js";
import { useDataViewsRoot } from "../../../../../hooks/index.js";
import {
  countAppliedFilters,
  listChipClauses,
  runInvokerFallback,
  spellInvoker,
} from "../../utils/index.js";
import { DeferredAddFilterWalk } from "../DeferredAddFilterWalk/index.js";
import type { SummaryButtonProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-views-query-bar-summary-button";

/** How many filter chips apply, as the query state stands. */
const countApplied = (state: QueryState): number =>
  countAppliedFilters(listChipClauses(state));

/**
 * Show the sheet modally, as the button's invoker command would.
 *
 * @note Impure: opens the dialog.
 */
const showSheet = (button: HTMLButtonElement, sheetId: string): void => {
  const sheet = button.ownerDocument.getElementById(sheetId);
  if (sheet instanceof HTMLDialogElement && !sheet.open) sheet.showModal();
};

/**
 * The narrow bar's summary of its filters, "Filters" with a Badge
 * counting those that apply, which opens the sheet. A native button whose
 * invoker command shows the sheet's dialog modally, so it works from the
 * first paint, before scripts run. Its name carries the count the Badge
 * shows, "Filters, 2 applied", in one visually hidden span, and the
 * Badge is hidden from assistive technology, so the visible label stays a
 * prefix of the name. The count is read narrowly, so a commit
 * renders only this. A press before the sheet's walk has loaded waits for
 * it, the button busy and drawn pressed, then shows the sheet.
 */
export default function SummaryButton({
  sheetId,
  group,
  onShow,
  onClick,
  className,
  ...rest
}: SummaryButtonProps): ReactElement {
  const { messages } = useDataViewsRoot("DataViewsQueryBar");
  const applied = useDataViewsValue(group.state, { select: countApplied });
  const [isWaiting, setWaiting] = useState(false);
  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    onClick?.(event);
    // WebKit focuses no button it presses: focused, the summary is what
    // the dialog gives focus back to as it closes.
    const button = event.currentTarget;
    button.focus({ preventScroll: true });
    if (DeferredAddFilterWalk.isLoaded()) {
      onShow();
      runInvokerFallback(event);
      return;
    }
    // The sheet opens with its walk, never before it.
    event.preventDefault();
    if (isWaiting) return;
    setWaiting(true);
    void DeferredAddFilterWalk.load().then(() => {
      setWaiting(false);
      // The bar widened meanwhile, the summary hidden: the press lapses.
      if (button.checkVisibility?.() === false) return;
      onShow();
      showSheet(button, sheetId);
    });
  };
  return (
    <Button
      {...rest}
      {...spellInvoker("show-modal", sheetId)}
      type="button"
      importance="secondary"
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      aria-busy={isWaiting || undefined}
      onClick={handleClick}
    >
      {/* While filters apply, one hidden span carries the whole name, so no
          browser spaces its comma apart. */}
      {applied > 0 ? (
        <span aria-hidden="true">{messages.filters}</span>
      ) : (
        messages.filters
      )}
      {applied > 0 && (
        <span className="assistive">
          {messages.filters}, {messages.filtersApplied({ applied })}
        </span>
      )}
      {applied > 0 && (
        <Badge
          value={applied}
          title={messages.filtersApplied({ applied })}
          aria-hidden="true"
        />
      )}
    </Button>
  );
}
