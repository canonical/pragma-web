import type { Predicate } from "@canonical/dataviews-core";
import type { QueryBarState } from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import {
  type ReactElement,
  type SyntheticEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Announcer } from "../../../../../../../common/index.js";
import { QueryChips } from "../../../../../../../group/QueryChips/index.js";
import {
  useDataViewsValue,
  useIsHydrated,
} from "../../../../../../../hooks/index.js";
import Context from "../../../../../Context.js";
import { useDataViewsRoot } from "../../../../../hooks/index.js";
import { DataViewsFilters } from "../../../DataViewsFilters/index.js";
import { useAnnounceOutcome, useAnswerCount } from "../../hooks/index.js";
import {
  findFirstControl,
  runInvokerFallback,
  spellInvoker,
} from "../../utils/index.js";
import { AddFilterWalk } from "./common/AddFilterWalk/index.js";
import { SheetChip } from "./common/SheetChip/index.js";
import type { SheetProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-views-query-bar-sheet";

/** Where focus goes once the chips show what a commit left. */
type FocusTarget =
  | { readonly kind: "removed"; readonly index: number }
  | { readonly kind: "added"; readonly id: string }
  | { readonly kind: "filters" };

/**
 * Run a write with a flag raised, and lower it however the write ends: how
 * the sheet tells its own commits from those made inside it.
 */
const writeFlagged = <TResult,>(
  flag: { current: boolean },
  write: () => TResult,
): TResult => {
  flag.current = true;
  try {
    return write();
  } finally {
    flag.current = false;
  }
};

/** The clauses that apply, as the bar words them. */
const readClauses = ({ clauses }: QueryBarState): QueryBarState["clauses"] =>
  clauses;

/** Where clearing the filters leads before scripts run. */
const readClearHref = ({ clearFiltersHref }: QueryBarState): string | null =>
  clearFiltersHref;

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
  ...rest
}: SheetProps): ReactElement {
  const root = useDataViewsRoot("DataViewsQueryBar");
  const { provider, messages } = root;
  const group = provider.store.query;
  const names = root.names;
  const hydrated = useIsHydrated();
  const titleId = useId();
  const formId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const chips = useDataViewsValue(bar.state, { select: readClauses });
  const clearHref = useDataViewsValue(bar.state, { select: readClearHref });
  const count = useAnswerCount(provider);
  const announceOutcome = useAnnounceOutcome(provider, announce);
  // Whether the sheet is writing a commit of its own, which says its own
  // outcome; any other commit made inside it, as the filters form's, says
  // the results it brings.
  const ownRef = useRef(false);
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);
  // Every part inside speaks through the sheet's region while it is open.
  const context = useMemo(() => ({ ...root, announce }), [root, announce]);

  // A dialog opened before scripts ran is open as they take over.
  // @note Impure: reads the dialog's open state.
  useLayoutEffect(() => {
    if (dialogRef.current?.open) onOpenChange(true);
  }, [onOpenChange]);

  // While open, a commit the sheet did not write itself, as the filters
  // form's, says the count it brings, coalesced with the next.
  // @note Impure: subscribes to the query state.
  const { noun: recordNoun } = names;
  useEffect(() => {
    if (!isOpen || !hydrated) return;
    let { slice } = group.state.get();
    return group.state.subscribe(() => {
      const next = group.state.get().slice;
      if (next === slice) return;
      slice = next;
      if (ownRef.current) return;
      announceOutcome((counted) =>
        messages.resultsUpdated({ count: counted, noun: recordNoun }),
      );
    });
  }, [isOpen, hydrated, group, announceOutcome, messages, recordNoun]);

  // The query group as "Add filter" writes to it: its addition is the
  // sheet's own commit, which says its own outcome.
  const ownGroup = useMemo(
    () => ({
      ...group,
      addPredicate: (predicate: Predicate) =>
        writeFlagged(ownRef, () => group.addPredicate(predicate)),
    }),
    [group],
  );

  /** Write a commit of the sheet's own, which says its own outcome. */
  const writeOwn = <TResult,>(write: () => TResult): TResult =>
    writeFlagged(ownRef, write);

  // Once the chips show what a commit left, focus moves on: after a
  // removal, to the next chip's remove control, else the previous one's,
  // else the first filters control; after "Add filter", to the new chip's
  // remove control; after Clear all, to the first filters control.
  // @note Impure: moves focus.
  useEffect(() => {
    const body = bodyRef.current;
    if (focusTarget === null || body === null) return;
    setFocusTarget(null);
    const removes = [...body.querySelectorAll<HTMLElement>(".chips .remove")];
    // Escaped, as a field's name can make the id any text.
    const findAdded = (id: string): HTMLElement | null =>
      body.querySelector<HTMLElement>(
        `[data-clause="${CSS.escape(id)}"] .remove`,
      );
    const chip =
      focusTarget.kind === "removed"
        ? (removes.at(focusTarget.index) ?? removes.at(focusTarget.index - 1))
        : focusTarget.kind === "added"
          ? findAdded(focusTarget.id)
          : undefined;
    const filters = body.querySelector(".filters");
    (chip ?? (filters && findFirstControl(filters)))?.focus();
  }, [focusTarget]);

  /** Remove a chip's clause, and move focus on from where it stood. */
  const remove = (clauseId: string): void => {
    const index = chips.findIndex(({ id: chip }) => chip === clauseId);
    const before = group.state.get();
    writeOwn(() => bar.remove(clauseId));
    // Refused, the clause stands, and the bar says why.
    if (group.state.get() === before) return;
    setFocusTarget({ kind: "removed", index });
  };

  /** Clear every filter, the search kept, and move focus to the filters. */
  const clearAll = (): void => {
    const refusals = writeOwn(() => group.clear(["filter"]));
    if (refusals.length > 0) {
      const reasons = refusals.map(({ reason }) => reason);
      announce(messages.filterRefused({ reasons, retained: true }));
      return;
    }
    announceOutcome((counted) =>
      messages.filtersCleared({ count: counted, noun: names.noun }),
    );
    setFocusTarget({ kind: "filters" });
  };

  const handleClose = (event: SyntheticEvent<HTMLDialogElement>): void => {
    onClose?.(event);
    onOpenChange(false);
  };

  // Before scripts, with an address: links, and the filters' GET form,
  // which the footer's Apply submits.
  const isBaseline = hasHref && !hydrated;
  const isBodyShown = isOpen || !hydrated;
  return (
    <dialog
      {...rest}
      ref={dialogRef}
      id={id}
      aria-labelledby={titleId}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      onClose={handleClose}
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
            <div ref={bodyRef} className="body">
              {chips.length > 0 && (
                <QueryChips className="chips" label={messages.appliedFilters}>
                  {chips.map((clause) => (
                    <SheetChip
                      key={clause.id}
                      clause={clause}
                      onRemove={remove}
                    />
                  ))}
                </QueryChips>
              )}
              {hydrated && (
                <AddFilterWalk
                  group={ownGroup}
                  announceOutcome={announceOutcome}
                  onAdded={(added) =>
                    setFocusTarget({ kind: "added", id: added })
                  }
                />
              )}
              {(hydrated || hasHref) && (
                <DataViewsFilters id={formId} className="filters" />
              )}
            </div>
          )}
          {isBodyShown && (
            <footer className="footer">
              {hydrated && (
                <Button type="button" importance="tertiary" onClick={clearAll}>
                  {messages.clearAllFilters}
                </Button>
              )}
              {!hydrated && clearHref !== null && (
                // Button's tertiary face, as the scripted route renders it.
                <a className="ds button tertiary" href={clearHref}>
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
                  {messages.showResults({ count })}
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
