import {
  createQueryBarSheet,
  type QueryBarSheetState,
} from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import {
  type ReactElement,
  type SyntheticEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { Announcer } from "../../../../../../../common/index.js";
import { QueryChips } from "../../../../../../../group/QueryChips/index.js";
import {
  useDataViewsValue,
  useFocusReport,
  useFocusRequest,
  useHydrationFocusHandoff,
  useIsHydrated,
  useMachine,
  useMergedRef,
} from "../../../../../../../hooks/index.js";
import Context from "../../../../../Context.js";
import { useDataViewsRoot } from "../../../../../hooks/index.js";
import { DataViewsFilters } from "../../../DataViewsFilters/index.js";
import { runInvokerFallback, spellInvoker } from "../../utils/index.js";
import { AddFilterWalk } from "./common/AddFilterWalk/index.js";
import { SheetChip } from "./common/SheetChip/index.js";
import type { SheetProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/styles.css";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/pageScrollLock.css";

const componentCssClassName = "ds data-views-query-bar-sheet";

const readClauses = ({
  clauses,
}: QueryBarSheetState): QueryBarSheetState["clauses"] => clauses;
const readClearHref = ({ clearHref }: QueryBarSheetState): string | null =>
  clearHref;
const readResultsLabel = ({ resultsLabel }: QueryBarSheetState): string =>
  resultsLabel;
const readFiltersId = ({ filtersId }: QueryBarSheetState): string => filtersId;

/**
 * The query bar's narrow form: the full-screen sheet its summary button
 * opens, a native modal dialog labelled by its title. It lists the clauses
 * that apply, each removable, and holds the full filters form; its footer
 * clears every filter, keeping the search, and closes it on a button that
 * reads the live result count. It keeps no state of its own: every control
 * commits as it changes, the results behind it update, and closing it,
 * by its close button, that footer button, Escape or the back gesture,
 * commits nothing and adds no history entry. While it is open, the bar's
 * announcements, and those of every part inside it, go to its own atomic
 * status region, since the page behind it is inert. Its body renders while
 * it is open once scripts run, and always before they do.
 *
 * Before scripts, where the navigation adapter spells hrefs, each chip's remove
 * control is a link to the query without its clause, Clear all a link to
 * the query without its filters, and the footer's Apply submits the
 * filters' GET form, which carries the search. Under the in-memory
 * default there is no address: the chips render inert, no filters form
 * renders, and the dialog still opens and closes.
 */
export default function Sheet({
  id,
  bar,
  hasHref,
  isOpen,
  onOpenChange,
  regionRef,
  announce,
  className,
  onClose,
  onCancel,
  ...rest
}: SheetProps): ReactElement {
  const root = useDataViewsRoot("DataViewsQueryBar");
  const { messages, names } = root;
  const hydrated = useIsHydrated();
  // Clear all is a link until scripts run: the button that replaces it takes
  // the link's focus, or a reader on it is left on nothing.
  const { outgoing: clearLink, successor: clearButton } =
    useHydrationFocusHandoff(hydrated);
  const titleId = useId();
  const formId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Every part inside speaks through the sheet's region while it is open.
  const context = useMemo(() => ({ ...root, announce }), [root, announce]);
  const config = useMemo(() => ({ bar }), [bar]);
  const sheet = useMachine(createQueryBarSheet, context, config);
  // Each read alone: what is typed in "Add filter" renders none of them.
  const clauses = useDataViewsValue(sheet.state, { select: readClauses });
  const clearHref = useDataViewsValue(sheet.state, { select: readClearHref });
  const resultsLabel = useDataViewsValue(sheet.state, {
    select: readResultsLabel,
  });
  const filtersId = useDataViewsValue(sheet.state, { select: readFiltersId });
  const attach = useMergedRef(useFocusReport(sheet), { ref: dialogRef });
  useFocusRequest(dialogRef, sheet);

  // A dialog opened before scripts ran is open as they take over.
  // @note Impure: reads the dialog's open state.
  useLayoutEffect(() => {
    if (dialogRef.current?.open) onOpenChange(true);
  }, [onOpenChange]);
  useLayoutEffect(() => sheet.setOpen(isOpen), [sheet, isOpen]);

  const handleClose = (event: SyntheticEvent<HTMLDialogElement>): void => {
    onClose?.(event);
    onOpenChange(false);
  };

  // The dialog's close request, as from the back gesture, leaves "Add filter"
  // instead of the sheet while it is open.
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
    onCancel?.(event);
    if (sheet.cancel()) event.preventDefault();
  };

  // Before scripts, with an address: links, and the filters' GET form,
  // which the footer's Apply submits.
  const isBaseline = hasHref && !hydrated;
  const isBodyShown = isOpen || !hydrated;
  return (
    <dialog
      {...rest}
      ref={attach}
      id={id}
      aria-labelledby={titleId}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      // Focus on a control with no id of the machine's, as Close, is told too.
      data-control="sheet"
      onClose={handleClose}
      onCancel={handleCancel}
    >
      <Context value={context}>
        {/* The modal surface, on the frame, so no rule for a Modal's own
            box reaches the full-screen dialog. */}
        <div className="frame modal">
          <header className="header">
            <h2 id={titleId} className="title">
              {messages.filterSheet({ noun: names.noun })}
            </h2>
            <Button
              {...spellInvoker("close", id)}
              type="button"
              importance="tertiary"
              icon="close"
              aria-label={messages.closeFilters}
              onClick={runInvokerFallback}
            />
          </header>
          {isBodyShown && (
            <div className="body">
              {clauses.length > 0 && (
                <QueryChips className="chips" label={messages.appliedFilters}>
                  {clauses.map((clause) => (
                    <SheetChip
                      key={clause.id}
                      clause={clause}
                      onRemove={sheet.remove}
                    />
                  ))}
                </QueryChips>
              )}
              {hydrated && <AddFilterWalk sheet={sheet} />}
              {(hydrated || hasHref) && (
                <DataViewsFilters
                  id={formId}
                  className="filters"
                  data-control={filtersId}
                />
              )}
            </div>
          )}
          {isBodyShown && (
            <footer className="footer">
              {hydrated && (
                <Button
                  ref={clearButton}
                  type="button"
                  importance="tertiary"
                  onClick={sheet.clear}
                >
                  {messages.clearAllFilters}
                </Button>
              )}
              {!hydrated && clearHref !== null && (
                // Button's tertiary face, as the scripted route renders it.
                <a
                  ref={clearLink}
                  className="ds button tertiary"
                  href={clearHref}
                >
                  {messages.clearAllFilters}
                </a>
              )}
              {isBaseline ? (
                <Button
                  type="submit"
                  form={formId}
                  importance="primary"
                  className="results"
                >
                  {messages.submitFilters}
                </Button>
              ) : (
                <Button
                  {...spellInvoker("close", id)}
                  type="button"
                  importance="primary"
                  className="results"
                  onClick={runInvokerFallback}
                >
                  {resultsLabel}
                </Button>
              )}
            </footer>
          )}
          {hydrated && isOpen && <Announcer ref={regionRef} atomic />}
        </div>
      </Context>
    </dialog>
  );
}
