import type {
  Count,
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  listDisplayEntries,
  resolveDisplayStatus,
  resolveEffectiveOrdering,
} from "@canonical/dataviews-core/bindings";
import {
  type ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DataLabelsContext,
  MessagesContext,
  StatusItem,
} from "../../../../common/index.js";
import {
  useDataViewsValue,
  useRowScopes,
  useStableCallback,
  useStableValue,
} from "../../../../hooks/index.js";
import { SelectAllOnPage } from "../../../../pattern/DataViews/common/renderers/DataCards/common/index.js";
import { describeStatus } from "../../../../utils/index.js";
import { DEFAULT_EXPANSION_STEP } from "../../constants.js";
import type {
  DateTimeMode,
  DateTimeWriting,
  TimelineDateTimeFormats,
  TimelineDecoration,
  TimelineItem,
  TimelineSortOrder,
} from "../../types.js";
import {
  areMappingsEqual,
  growWindow,
  isReachHeld,
  mapRecord,
  readReach,
  resolveMarkerSizes,
  writeDateTime,
} from "../../utils/index.js";
import { EventList, type NamedEvent } from "../EventList/index.js";
import type { ScopedDataTimelineProps } from "./types.js";

const componentCssClassName = "ds data-timeline";

/** The row scopes serve the select-all control alone, which observes no field. */
const NO_FIELDS: readonly string[] = [];

/**
 * Whether the page's identities only extend the ones held: a window grown
 * past the page keeps the events it showed, and what was revealed with them.
 */
const isExtended = (held: readonly string[], next: readonly string[]) =>
  held.length > 0 &&
  next.length >= held.length &&
  held.every((id, at) => next[at] === id);

/** Every date format left to its default. */
const NO_FORMATS: TimelineDateTimeFormats = {};

/**
 * The timeline's body within its UI scope, with its words and names supplied
 * resolved: what DataTimeline renders, and what the connected timeline renders
 * with its root's. It reads the provider's store and edits nothing but the
 * window and the selection: the filters and the order are the shared parts'.
 *
 * @note Impure: observes the provider, and its rows' scopes, while mounted.
 *
 * @implements ds:global.pattern.timeline
 */
export default function ScopedDataTimeline<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider,
  mapping,
  label,
  selectable = false,
  getRowLabel,
  decorate,
  renderStatus,
  messages,
  names,
  markerCombination = "all-sizes",
  dateTimePosition = "trailing",
  expansion = {},
  dateTimeFormats = NO_FORMATS,
  trailing,
  renderItem,
  onVisibleItemsChange,
  className,
  ...rest
}: ScopedDataTimelineProps<TFields, TRow>): ReactElement {
  if (provider.collection.schema.findField(mapping.dateTime)?.kind !== "date") {
    throw new Error(
      `DataTimeline reads its dates from "${mapping.dateTime}", which is not a date field`,
    );
  }
  useEffect(() => provider.observe(), [provider]);
  const scopes = useRowScopes(provider, NO_FIELDS);
  const { query: queryGroup, answer: answerGroup, visit } = provider.store;
  const query = useDataViewsValue(queryGroup.state);
  const answer = useDataViewsValue(answerGroup.state);
  const status = useStableValue(
    resolveDisplayStatus(query, answer),
    areDisplayStatusesEqual,
  );
  const model = answer.rows;
  const mapped = useStableValue(mapping, areMappingsEqual);
  const decorateRow = useStableCallback(
    (row: TRow, rowId: string): TimelineDecoration =>
      decorate === undefined ? {} : decorate(row, rowId),
  );
  const nameRow = useStableCallback(
    (row: TRow, rowId: string): string | null =>
      getRowLabel === undefined ? null : getRowLabel(row, rowId),
  );
  const events = useMemo(() => {
    // The core keeps rows under a status that speaks about them and withholds them behind every other.
    const kept = listDisplayEntries({ rowIds: model.ids, status }).some(
      (entry) => entry.kind === "record",
    );
    const items = kept
      ? model.entries.map(({ id, record }): NamedEvent => {
          const item = mapRecord(record, id, mapped, decorateRow);
          return {
            ...item,
            name:
              nameRow(record, id) ?? item.description ?? item.eventLabel ?? id,
          };
        })
      : [];
    return resolveMarkerSizes(items, markerCombination);
  }, [model, status, mapped, decorateRow, nameRow, markerCombination]);
  const visible = useMemo(
    () =>
      events.map(({ item: { name: _name, ...item } }): TimelineItem => item),
    [events],
  );
  const reportVisible = useStableCallback((shown: TimelineItem[]) => {
    onVisibleItemsChange?.(shown);
  });
  useEffect(() => {
    reportVisible(visible);
  }, [visible, reportVisible]);
  // The order the query puts the events in, read, never set: the sort panel sets it.
  const lead = resolveEffectiveOrdering(
    query.slice,
    provider.capabilities.sort,
  ).terms.at(0);
  let order: TimelineSortOrder | null = null;
  if (lead?.field === mapping.dateTime) {
    order = lead.direction === "desc" ? "newest" : "oldest";
  }
  const isFiltered =
    query.slice.filter.length > 0 || (query.slice.search ?? "") !== "";
  // A new page starts collapsed again; the same page refreshed, or grown
  // past its end, keeps what was revealed.
  const held = useStableValue(model.ids, isExtended);
  const page = useMemo(() => held.join("\u0000"), [held]);
  const step =
    expansion === false
      ? DEFAULT_EXPANSION_STEP
      : (expansion.step ?? DEFAULT_EXPANSION_STEP);
  // What the rows said of the collection past the page, held while a grown window loads.
  const reach = useStableValue(
    readReach(query, answer, provider.capabilities.pagination),
    isReachHeld,
  );
  const total: Count = reach.more
    ? reach.total
    : { kind: "exact", value: events.length };
  // "Show more" past the page is the store's window command, grown by one step.
  const requestMore = useStableCallback(() => {
    const { page: first, size } = growWindow(
      queryGroup.state.get().window,
      step,
    );
    queryGroup.navigateWindow({ page: first, size, cursor: null });
  });
  const moreHref = reach.more
    ? queryGroup.spellHref({
        slice: query.slice,
        window: growWindow(query.window, step),
      })
    : null;
  // Every event's date shows in one form; activating any date switches them all.
  const [dateMode, setDateMode] = useState<DateTimeMode>("absolute");
  const { toggleable = true, tooltip = true }: TimelineDateTimeFormats =
    dateTimeFormats;
  const writing: DateTimeWriting = {
    mode: dateMode,
    toggleable,
    tooltip,
    // Only a toggleable date is drawn as the control that calls this.
    toggle: () => {
      setDateMode((current) =>
        current === "absolute" ? "relative" : "absolute",
      );
    },
    format: (value) =>
      writeDateTime(value, dateMode, dateTimeFormats, Date.now()),
  };
  const describe = useCallback(
    (shown: DisplayStatus) =>
      describeStatus(shown, messages, { noun: names.noun }),
    [messages, names],
  );
  return (
    <MessagesContext value={messages}>
      <DataLabelsContext value={names}>
        <section
          {...rest}
          className={[
            componentCssClassName,
            trailing === undefined ? null : "has-trailing",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label={label}
          aria-busy={answer.pendingRequestId !== null}
        >
          {selectable ? (
            <SelectAllOnPage visit={visit} ids={scopes.ids} />
          ) : null}
          {status === null ? null : (
            <StatusItem
              status={status}
              renderStatus={renderStatus ?? describe}
            />
          )}
          <EventList
            key={page}
            events={events}
            dateTimePosition={dateTimePosition}
            formats={writing}
            expansion={expansion}
            visit={selectable ? visit : null}
            renderItem={renderItem ?? null}
            order={order}
            isFiltered={isFiltered}
            total={total}
            requestMore={reach.more ? requestMore : null}
            moreHref={moreHref}
          />
          {trailing === undefined ? null : (
            <div className="trailing">{trailing}</div>
          )}
        </section>
      </DataLabelsContext>
    </MessagesContext>
  );
}
