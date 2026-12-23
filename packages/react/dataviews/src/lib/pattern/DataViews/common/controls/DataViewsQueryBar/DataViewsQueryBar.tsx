import {
  assertInvariant,
  QUERY_KEYS,
  readKeyPress,
} from "@canonical/dataviews-core/bindings";
import type { FocusEvent, KeyboardEvent, ReactElement } from "react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { QueryInput } from "../../../../../component/QueryInput/index.js";
import { QueryChips } from "../../../../../group/QueryChips/index.js";
import { useFocusReport, useIsHydrated } from "../../../../../hooks/index.js";
import { useDataViewsRoot } from "../../../hooks/index.js";
import { FiltersDisclosure } from "./common/FiltersDisclosure/index.js";
import {
  MessageLine,
  type MessageLineEntry,
} from "./common/MessageLine/index.js";
import { QueryBarChip } from "./common/QueryBarChip/index.js";
import { QuickFilter } from "./common/QuickFilter/index.js";
import { SearchForm } from "./common/SearchForm/index.js";
import { Sheet } from "./common/Sheet/index.js";
import { SummaryButton } from "./common/SummaryButton/index.js";
import {
  useFieldOverflow,
  useLinkFocusHandoff,
  useNarrowMode,
  useQueryBar,
  useQuickFilterPanels,
  useQuickFilters,
  useSheetAnnouncer,
} from "./hooks/index.js";
import type { DataViewsQueryBarProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-views-query-bar";

/** A bar with no quick filters. */
const NO_FILTERS: NonNullable<DataViewsQueryBarProps["quickFilters"]> =
  Object.freeze([]);

/**
 * A query bar narrows a collection with typed clauses and free text in one
 * field. Each clause is a query chip: a field, an operator and a value. It
 * places them in a **QueryInput**, whose suggestions it fills with fields,
 * operators and values as the person types. It commits each clause to the
 * store's query state, and it reads the chips, the counts and the
 * `current` marks from that state. Unlike **SearchInput**, which takes one
 * piece of text, a query bar builds structured clauses. Unlike Landscape's
 * **Search Query Editor**, it needs no grammar: every clause is built from
 * suggestions.
 *
 * `import { DataViewsQueryBar } from "@canonical/dataviews-react";`
 *
 * @implements ds:global_dataviews.component.query_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsQueryBar({
  label,
  quickFilters,
  presets,
  className,
  onKeyDown,
  onFocus,
  onBlur,
  onPointerDownCapture,
  ...rest
}: DataViewsQueryBarProps): ReactElement {
  const {
    provider,
    messages,
    names,
    announce: announceToRoot,
  } = useDataViewsRoot("DataViewsQueryBar");
  // While the sheet is open, the bar speaks through the sheet's region.
  const { regionRef, announce } = useSheetAnnouncer(announceToRoot);
  const { schema } = provider.collection;
  for (const field of Object.keys(presets ?? {})) {
    if (schema.findField(field) === undefined) {
      throw new Error(
        `DataViewsQueryBar: the schema has no field "${field}" to offer presets for`,
      );
    }
  }
  const group = provider.store.query;
  const hydrated = useIsHydrated();
  // Whether the navigation adapter spells hrefs, as baseline links need.
  const hasHref = useMemo(
    () => group.spellHref(group.state.get()) !== null,
    [group],
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const entryRef = useRef<HTMLInputElement>(null);
  // The narrow form's sheet, which the summary button shows.
  const sheetId = useId();
  const [isSheetOpen, setSheetOpen] = useState(false);
  // Each quick filter's panel, held so they hide as the sheet shows.
  const { collectPanel, hidePanels } = useQuickFilterPanels();
  const quickRef = useRef<HTMLDivElement>(null);
  const scope = { provider, messages, names, announce };
  const quick = useQuickFilters(quickRef, scope, quickFilters ?? NO_FILTERS);
  const { machine: bar, view } = useQueryBar(rootRef, scope, presets);
  const { clauseIds, suggestions, searchOnly } = view;
  useFieldOverflow(rootRef);
  useLinkFocusHandoff(rootRef, hydrated);
  useNarrowMode(
    rootRef,
    entryRef,
    () => bar.setSearchOnly(true),
    () => {
      // Widened with the sheet open, as a phone turned: the summary that
      // opened it is gone, so the sheet closes and focus goes to the entry.
      const sheet = rootRef.current?.ownerDocument.getElementById(sheetId);
      if (sheet instanceof HTMLDialogElement && sheet.open) {
        sheet.close();
        entryRef.current?.focus();
      }
      bar.setSearchOnly(false);
    },
  );
  // What was typed in the plain input before scripts ran is kept.
  // @note Impure: reads the entry as the server drew it.
  useLayoutEffect(() => {
    const entry = assertInvariant(
      entryRef.current,
      "the entry renders before its effects run",
    );
    if (entry.value !== (group.state.get().slice.search ?? "")) {
      bar.type("entry", entry.value);
    }
  }, [group, bar]);

  /** Whether focus is on a quick filter, which the field's clause ends before. */
  const isInQuickFilters = (element: Element | null): boolean =>
    quickRef.current?.contains(element) === true;
  // Whether focus left the field while a clause was open: focus that comes
  // back as the clause ends is given up.
  const hasLeftRef = useRef(false);
  const leave = (): void => {
    hasLeftRef.current ||= bar.state
      .get()
      .clauses.some(({ entry }) => entry !== null);
    bar.leave();
  };
  // @note Impure: moves focus.
  useEffect(() => {
    if (!hasLeftRef.current) return;
    hasLeftRef.current = false;
    const { activeElement } = document;
    if (
      activeElement instanceof HTMLElement &&
      rootRef.current?.contains(activeElement)
    ) {
      activeElement.blur();
    }
  });
  const focusReport = useFocusReport(rootRef, {
    arrive: (id) => {
      if (isInQuickFilters(document.activeElement)) leave();
      else bar.arrive(id);
    },
    leave,
  });

  const handleBlur = (event: FocusEvent<HTMLDivElement>): void => {
    onBlur?.(event);
    // An open clause applies before the press on a quick filter lands.
    if (isInQuickFilters(event.relatedTarget)) leave();
    else focusReport.onBlur(event);
  };

  // Focus going to a chip arrives before what is typed in a panel applies,
  // which can remove that very chip.
  const handleQuickBlur = ({
    relatedTarget,
  }: FocusEvent<HTMLDivElement>): void => {
    if (isInQuickFilters(relatedTarget)) return;
    const control = relatedTarget?.closest<HTMLElement>(
      ".ds.query-input [data-control]",
    );
    const id = control?.dataset["control"];
    if (id !== undefined) bar.arrive(id);
  };

  // A caller's own handlers run first, and can keep a key from the bar.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    const target = event.target as HTMLElement;
    const id =
      target.closest<HTMLElement>("[data-control]")?.dataset["control"];
    if (event.defaultPrevented || id === undefined) return;
    const input = target instanceof HTMLInputElement ? target : null;
    if (!bar.press(id, readKeyPress(event.nativeEvent, input))) return;
    event.preventDefault();
    const chipId = target.closest(".ds.query-chip")?.id;
    // Another clause that takes a removed one's id keeps focus on its part.
    if (
      (event.key === "Delete" || event.key === "Backspace") &&
      bar.state.get().clauses.some((clause) => clause.id === chipId)
    ) {
      bar.focused();
    }
  };

  /** A notice as the message line shows it, with its merge where it has one. */
  const readEntry = ({
    id,
    severity,
    text,
    mergeLabel,
    mergeHref,
  }: (typeof view.notices)[number]): MessageLineEntry => {
    const entry = { id, severity, text };
    if (mergeLabel === null) return entry;
    if (hydrated) {
      const onAction = (): void => bar.merge(id);
      return { ...entry, action: { label: mergeLabel, onAction } };
    }
    // Before scripts, a link to the merged query where there is an address.
    return mergeHref === null
      ? entry
      : { ...entry, action: { label: mergeLabel, href: mergeHref } };
  };

  const isListed =
    suggestions.status === "open" || suggestions.status === "loading";
  const loadingProps =
    suggestions.status === "loading"
      ? ({ loading: true, loadingLabel: suggestions.text } as const)
      : {};
  // The clear control shows only while there is something to clear: before
  // scripts, as a link to the query without its filters and search.
  const clearProps = view.clearable
    ? {
        onClear: bar.clear,
        clearLabel: messages.clearFiltersAndSearch,
        ...(hydrated || view.clearHref === null
          ? {}
          : { clearHref: view.clearHref }),
      }
    : {};

  const search = (
    <SearchForm hasHref={hasHref}>
      <QueryInput
        ref={entryRef}
        // Narrow, the entry only searches, and is named and prompted so.
        label={
          label ??
          (searchOnly
            ? messages.searchEntry({ noun: names.noun })
            : messages.queryBar({ noun: names.noun }))
        }
        // Narrow, the keys the description names reach no chip.
        description={searchOnly ? undefined : messages.queryBarDescription}
        placeholder={
          searchOnly
            ? messages.searchEntryPlaceholder
            : messages.queryBarPlaceholder
        }
        value={view.text}
        name={hasHref ? QUERY_KEYS.search : undefined}
        onValueChange={(text) => bar.type("entry", text)}
        open={suggestions.status !== "closed"}
        options={isListed ? suggestions.options : undefined}
        highlighted={
          isListed ? (suggestions.highlighted ?? undefined) : undefined
        }
        onOptionSelect={bar.choose}
        onHighlightChange={(id) => bar.highlight(id ?? null)}
        emptyText={
          suggestions.status === "empty" ? suggestions.text : undefined
        }
        {...loadingProps}
        footer={
          suggestions.status === "closed"
            ? undefined
            : (suggestions.footer ?? undefined)
        }
        activeItem={view.tabStop}
        hiddenLabel={messages.hiddenChips}
        {...clearProps}
      >
        {/* Narrow, the chips are the sheet's: the entry holds none, so it
            shows its prompt. Before scripts, the stylesheet hides them. */}
        {!searchOnly && clauseIds.length > 0 && (
          <QueryChips label={messages.appliedFilters}>
            {clauseIds.map((id) => (
              <QueryBarChip key={id} id={id} bar={bar} />
            ))}
          </QueryChips>
        )}
      </QueryInput>
    </SearchForm>
  );

  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it hears the keys and focus of the controls inside, which carry the roles */}
      <div
        {...rest}
        ref={rootRef}
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
        // Until scripts run, nothing moves the rows below the field, so the
        // field stays in flow.
        data-hydrated={hydrated || undefined}
        // A control the bar's keys do not serve, as Clear, still ends its list.
        data-control={hydrated ? "query-bar" : undefined}
        onKeyDown={handleKeyDown}
        onFocus={(event) => {
          onFocus?.(event);
          focusReport.onFocus();
        }}
        onBlur={handleBlur}
        onPointerDownCapture={(event) => {
          onPointerDownCapture?.(event);
          focusReport.onPointerDownCapture();
        }}
      >
        {quick.filters.length === 0 ? (
          search
        ) : (
          <div className="line">
            {search}
            <div
              ref={quickRef}
              className="quick-filters"
              onBlurCapture={handleQuickBlur}
            >
              {quick.filters.map((filter) => (
                <QuickFilter
                  key={filter.field}
                  filter={filter}
                  filters={quick.machine}
                  hasHref={hasHref}
                  panelRef={collectPanel(filter.field)}
                />
              ))}
            </div>
          </div>
        )}
        <SummaryButton
          className="summary"
          sheetId={sheetId}
          applied={view.applied}
          onShow={() => {
            hidePanels();
            setSheetOpen(true);
          }}
        />
        <MessageLine
          className="messages"
          entries={view.notices.map(readEntry)}
        />
        {hasHref && !hydrated && (
          <FiltersDisclosure className="filters" applied={view.applied} />
        )}
      </div>
      {/* Beside the bar, not in it: the bar's keys and blur never hear the
          sheet, and its modal dialog is drawn in the top layer anyway. */}
      <Sheet
        id={sheetId}
        group={group}
        hasHref={hasHref}
        isOpen={isSheetOpen}
        onOpenChange={setSheetOpen}
        regionRef={regionRef}
        announce={announce}
      />
    </>
  );
}
