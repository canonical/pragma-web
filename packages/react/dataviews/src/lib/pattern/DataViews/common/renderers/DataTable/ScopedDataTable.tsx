import type {
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  assertInvariant,
  type ColumnToSize,
  createColumnLayout,
  createGridInteraction,
  isDataViewsProvider,
  listDisplayEntries,
  type RowChannels,
  readProviderHost,
  readSizingBounds,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import {
  type CSSProperties,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { MessagesContext } from "../../../../../common/index.js";
import {
  useDataViewsValue,
  useIsHydrated,
  useMergedRef,
  useRowScopes,
  useStableCallback,
  useStableValue,
} from "../../../../../hooks/index.js";
import {
  DataTableSettingsMenu,
  type SettingsMenuFacts,
} from "../../../../../subcomponent/DataTableSettingsMenu/index.js";
import {
  assertColumnsOver,
  describeStatus,
  readFieldName,
} from "../../../../../utils/index.js";
import { VIRTUALIZED } from "../../../../../virtualization/constants.js";
import type {
  DataTableVirtualization,
  EntryRenderer,
  VirtualizedBodyProps,
} from "../../../../../virtualization/types.js";
import {
  type AnyDataTableColumn,
  HeaderCell,
  Row,
  SelectAllCell,
  SettingsCell,
  StatusRow,
  TableBody,
} from "./common/index.js";
import { areColumnModelsEqual, readSizing } from "./common/utils/index.js";
import {
  useColumnArrangement,
  useColumnManagement,
  useFooterReserve,
  useHeaderSort,
  useTableArrangement,
  useTableGeometry,
  useTabStop,
} from "./hooks/index.js";
import type { DrawnBody, ScopedDataTableProps } from "./types.js";
import "./styles.css";

/** The root: one border around the table and its footer. */
const componentCssClassName = "ds data-table";

/**
 * `dense` is the design system's own density class: it sets the channel the
 * stylesheet reads for row height and cell padding, so the table is dense
 * wherever it sits.
 */
const tableCssClassName = "table dense";

/** Whether a footer node draws anything: `cond && <X />` leaves it out. */
const isDrawn = (node: ReactNode): boolean =>
  node !== undefined &&
  node !== null &&
  !(typeof node === "string" && node.trim() === "") &&
  typeof node !== "boolean";

/** One identity for a source that orders by nothing. */
const NO_SORTABLE_FIELDS: readonly string[] = Object.freeze([]);

/** A record answers to its own identity until the caller names it better. */
const labelRowById = (_row: object, rowId: string): string => rowId;

/**
 * The body a virtualization descriptor carries, given what a virtualized body
 * renders from: the entries and their renderer, the row model, and the
 * published tracks, which re-wrap cells when they change.
 */
const renderVirtualizedBody = (
  virtualization: DataTableVirtualization,
  props: Omit<VirtualizedBodyProps, "estimatedRowHeight">,
): ReactElement => {
  const { body: Body, estimatedRowHeight } = virtualization[VIRTUALIZED];
  return <Body {...props} estimatedRowHeight={estimatedRowHeight} />;
};

/**
 * The data table presents structured data in rows and columns, with sorting,
 * row selection, inline editing, column management and grouping. It suits
 * application products where users work with medium to large datasets, and it
 * adapts across viewport sizes. Use it for machine inventories, user lists and
 * job histories, where users compare records attribute by attribute. Each of
 * its parts is documented as a separate subcomponent.
 *
 * This implementation draws the table in its frame, given its words and
 * announcer rather than resolving them.
 *
 * @implements ds:apps.pattern.datatable
 *
 * @note Impure: observes the provider, the grid interaction and the
 * footer's size while mounted.
 */
export default function ScopedDataTable<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider,
  columns,
  label,
  selectable = false,
  getRowLabel = labelRowById,
  renderStatus,
  virtualization,
  settings,
  footer,
  messages,
  announce,
  announcer,
  id,
  tableProps,
  className,
  style,
  ref,
  ...rest
}: ScopedDataTableProps<TFields, TRow>): ReactElement {
  if (!isDataViewsProvider(provider)) {
    throw new Error(
      "DataTable requires a provider created by createDataViewsProvider",
    );
  }
  const hasSettings = isValidElement(settings);
  // Where the table keeps its arrangement: under its id in the provider's
  // presentation, or for the mount without one.
  const arrangement = useTableArrangement(provider, hasSettings, { id });
  assertColumnsOver(columns, provider.collection, "DataTable");
  // Observed for as long as the table is mounted: a standalone table is a
  // mount that reads the provider, and the ref-count makes a table inside
  // a root that already observes cost nothing.
  useEffect(() => provider.observe(), [provider]);
  const { readApplicability } = readProviderHost(provider);
  const { collection } = provider;
  // The types a field applies to, read with its heading; null on a
  // collection of one type, where every field applies.
  const readScope = (field: string): readonly string[] | null =>
    collection.types === null
      ? null
      : (collection.schema.findField(field)?.appliesTo ?? null);
  // Sorting is offered from the same declaration Filters reads.
  const declared = provider.capabilities;
  const sortableFields =
    declared.sort.terms === 0 ? NO_SORTABLE_FIELDS : declared.sort.fields;
  // A set, because the header asks once per column and the table redraws on
  // every frame of a resize. One identity for "nothing is sortable", so the
  // memo holds there too.
  const orderable = useMemo(() => new Set(sortableFields), [sortableFields]);
  const baseId = useId();
  const hydrated = useIsHydrated();

  // The columns the presentation shows, in its order. Both derivations
  // below are keyed on content, not on array identity: a caller who
  // rebuilds its column array on every render must not re-mint the layout,
  // the interaction or one row scope, nor re-render one cell. The two keys
  // are separate because they answer different questions — a caller's
  // inline `header` node must not cost anyone a new layout.
  const rendered = useColumnArrangement(
    arrangement.table,
    arrangement.presentation,
    columns,
  );
  const model = useStableValue(rendered, areColumnModelsEqual);

  const fields = useMemo<readonly string[]>(
    () => model.map(readFieldName),
    [model],
  );
  const declaredTracks = useMemo<readonly ColumnToSize[]>(
    () =>
      model.map((column) => ({ id: column.id, sizing: readSizing(column) })),
    [model],
  );
  const columnIds = useMemo(
    () => declaredTracks.map((track) => track.id),
    [declaredTracks],
  );

  // The layout is this table's view over the presentation it keeps its
  // arrangement in: its widths are read from there and a resize is written
  // there, so nothing here holds a width of its own.
  const { table, presentation } = arrangement;
  const layout = useMemo(
    () => createColumnLayout({ table, columns: declaredTracks, presentation }),
    [declaredTracks, table, presentation],
  );
  const interaction = useMemo(() => createGridInteraction(layout), [layout]);
  // Subscribed from an effect, never from the render that built it: React
  // may discard a render — StrictMode double-invokes the body, and a
  // concurrent render can be thrown away — and a subscription taken at
  // construction would outlive the interaction nothing else holds.
  useEffect(() => interaction.observe(), [interaction]);

  const geometry = useTableGeometry(layout, interaction, columnIds);
  const scopes = useRowScopes(provider, fields);
  const state = useDataViewsValue(provider.state);
  // The core's answer, held at one reference while it says the same thing,
  // so the entries are listed again only when a row identity or the status
  // changes.
  const status = useStableValue(
    resolveDisplayStatus(state),
    areDisplayStatusesEqual,
  );
  const ids = useDataViewsValue(scopes.ids);
  // The core decides what the body shows: the status row first, then the
  // rows where the status keeps them.
  const entries = useMemo(
    () => listDisplayEntries({ rowIds: ids, status }),
    [ids, status],
  );

  // The header row's sort: the ordering in force and what each column shows
  // of it, the column that claims it, refusals, no-JS destinations, and the
  // actions every header shares, each announcing what it did.
  const headerSort = useHeaderSort(
    provider,
    rendered,
    state.slice,
    state.window,
    messages,
    announce,
  );

  // The columns' visibility and places, as the settings menu offers them
  // and every change to them is announced. The header row takes the focus a
  // hidden column's own controls leave.
  const headerRow = useRef<HTMLTableRowElement>(null);
  // The frame and its footer, whose measured height the frame keeps clear.
  const frame = useRef<HTMLDivElement>(null);
  const holdFrame = useCallback((node: HTMLDivElement) => {
    frame.current = node;
    return undefined;
  }, []);
  const footerBox = useRef<HTMLDivElement>(null);
  const footerDrawn = isDrawn(footer);
  useFooterReserve(frame, footerBox, footerDrawn);
  const {
    settings: columnSettings,
    readOffers,
    resettable,
    reason,
    changeColumn,
    resetColumns,
    listDestinations,
  } = useColumnManagement(
    provider,
    arrangement,
    columns,
    headerRow,
    messages,
    announce,
  );
  // One value while none of it changes, so a frame of a resize re-renders
  // no settings menu.
  const menu = useMemo<SettingsMenuFacts>(
    () => ({
      settings: columnSettings,
      resettable,
      reason,
      hydrated,
      onChange: changeColumn,
      onReset: resetColumns,
      listDestinations,
    }),
    [
      columnSettings,
      resettable,
      reason,
      hydrated,
      changeColumn,
      resetColumns,
      listDestinations,
    ],
  );

  // The frame is the root, so a caller's ref is merged onto it beside the
  // frame's own. The merge holds the caller's ref behind one identity, so
  // a ref rebuilt per render never re-attaches the frame.
  const attachFrame = useMergedRef(holdFrame, { ref });
  // The table's own container ref: the solver measures it.
  const attachTable = useMergedRef(geometry.attach);

  // The messages' words for a status, unless the caller renders its own.
  const describe = useCallback(
    (shown: DisplayStatus) => describeStatus(shown, messages),
    [messages],
  );
  const statusRenderer = renderStatus ?? describe;
  // Held behind one identity: a status renderer written inline must not
  // re-render every row.
  const showStatus = useStableCallback(statusRenderer);
  // While a status shows, the latest renderer, so a new one is shown at
  // once; otherwise the held one, which re-renders nothing.
  const renderer = status === null ? showStatus : statusRenderer;

  // A header's controls: a sort the source honours, and a resize handle on
  // every column but the last, whose edge is the table's own; the header
  // keeps the handle's place while column changes wait.
  const isSortable = (column: AnyDataTableColumn): boolean =>
    column.sortable === true && orderable.has(readFieldName(column));
  const isResizable = (column: AnyDataTableColumn, position: number): boolean =>
    column.resizable === true && position < rendered.length - 1;
  // The table is a tab stop only where nothing inside is; only the
  // settings menu draws links of its own.
  const tabIndex = useTabStop(
    provider,
    headerRow,
    rendered,
    isSortable,
    hasSettings && settings.type === DataTableSettingsMenu,
  );

  // The tracks a row renders: selection, the columns, the settings cell.
  const tracks = Number(selectable) + rendered.length + Number(hasSettings);

  // The body is the expensive render: every row and its cells. It is built
  // with the channels of its rows, read from the registry as it stands now,
  // and its renderer reads those alone: a body drawn later, deferred, never
  // reads the registry, which may have dropped its rows since.
  const channels = useMemo(
    () =>
      new Map(
        entries.flatMap((entry) =>
          entry.kind === "record"
            ? [[entry.rowId, scopes.readRow(entry.rowId)] as const]
            : [],
        ),
      ),
    [entries, scopes],
  );
  // Whether a drawn row's channels are the ones the committed body holds: a
  // row the model dropped, or dropped and minted anew, takes no command. A
  // render that has not committed, such as a pending transition, moves
  // nothing.
  const committed = useRef(channels);
  useLayoutEffect(() => {
    committed.current = channels;
  }, [channels]);
  const isCurrent = useCallback(
    (drawnChannels: RowChannels<object>) =>
      committed.current.get(drawnChannels.id) === drawnChannels,
    [],
  );
  const body = useMemo<DrawnBody>(() => {
    // One renderer for either body: the bodies key, place and measure rows
    // without knowing them.
    const renderEntry: EntryRenderer = (entry, placement) =>
      entry.kind === "status" ? (
        <StatusRow
          ref={placement?.ref}
          position={placement?.position}
          status={entry.status}
          renderStatus={renderer}
          span={tracks}
        />
      ) : (
        <Row
          ref={placement?.ref}
          position={placement?.position}
          gap={placement?.gap}
          provider={provider}
          channels={assertInvariant(
            channels.get(entry.rowId),
            "the channels of every row the body draws",
          )}
          columns={rendered}
          selectable={selectable}
          getRowLabel={getRowLabel}
          readApplicability={readApplicability}
          isCurrent={isCurrent}
        />
      );
    return { entries, renderEntry, model, selectable, scopes, channels };
  }, [
    entries,
    channels,
    isCurrent,
    scopes,
    renderer,
    tracks,
    provider,
    rendered,
    model,
    selectable,
    getRowLabel,
    readApplicability,
  ]);
  // New entries draw at transition priority, so input in the same event
  // commits first. A body draws at once when its entries are the current
  // ones, when the columns, the selection column or the registry changed,
  // so the header and the cells always agree, and when virtualized, since
  // its range bounds it.
  const deferred = useDeferredValue(body);
  const drawn =
    virtualization !== undefined ||
    deferred.entries === entries ||
    deferred.model !== model ||
    deferred.selectable !== selectable ||
    deferred.scopes !== scopes
      ? body
      : deferred;
  // Busy while a request is in flight or the rows drawn are not yet the
  // answer's: the root says so over retained rows as over none.
  const busy = state.pendingRequestId !== null || drawn !== body;
  // What select-all acts on: the drawn rows whose channels are current.
  // While old rows are still drawn, none the model dropped is selectable.
  const drawnIds = useMemo(() => {
    if (drawn === body) {
      return ids;
    }
    return drawn.entries.flatMap((entry) =>
      entry.kind === "record" &&
      drawn.channels.get(entry.rowId) === channels.get(entry.rowId)
        ? [entry.rowId]
        : [],
    );
  }, [drawn, body, ids, channels]);

  // The table's own attributes; its class name and style merge with its
  // own, and the geometry is written after the caller's style.
  const {
    className: tableClassName,
    style: tableStyle,
    ...tableRest
  } = tableProps ?? {};
  // A custom property, which `CSSProperties` does not spell.
  const geometryStyle = {
    ...tableStyle,
    "--data-table-columns": geometry.template,
  } as CSSProperties;

  return (
    <MessagesContext value={messages}>
      <div
        {...rest}
        ref={attachFrame}
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
        style={style}
      >
        {/* A native table, drawn on one shared track list: its stylesheet
            lays rows out as grids, so no row sizes itself by its content. */}
        <table
          {...tableRest}
          tabIndex={tabIndex}
          id={id}
          ref={attachTable}
          className={[
            tableCssClassName,
            // A virtualized table is its own bounded scroll viewport.
            virtualization === undefined ? null : "bounded",
            tableClassName,
          ]
            .filter(Boolean)
            .join(" ")}
          style={geometryStyle}
          aria-label={label}
          aria-busy={busy}
          // Every logical row, the header's included, so a row a virtualized
          // table has not mounted is still counted.
          aria-rowcount={
            virtualization === undefined ? undefined : entries.length + 1
          }
        >
          <thead className="header">
            <tr
              ref={headerRow}
              className="row"
              aria-rowindex={virtualization === undefined ? undefined : 1}
            >
              {selectable ? (
                <SelectAllCell
                  selection={provider.selection}
                  ids={drawnIds}
                  reserve={geometry.reserve}
                />
              ) : null}
              {rendered.map((column, position) => {
                const field = readFieldName(column);
                const sortable = isSortable(column);
                return (
                  <HeaderCell
                    key={column.id}
                    column={column}
                    sortable={sortable}
                    scope={readScope(field)}
                    precedence={headerSort.precedences.get(field) ?? null}
                    primary={column.id === headerSort.primaryColumnId}
                    // Spelled only while it is rendered: once scripts take over
                    // the header is a button, and nothing reads a destination.
                    destination={
                      sortable && !hydrated
                        ? headerSort.spellDestination(column.id)
                        : null
                    }
                    hydrated={hydrated}
                    reason={headerSort.readReason(column.id)}
                    onClearRefusal={headerSort.clearRefusal}
                    onSort={headerSort.sortColumn}
                    removable={headerSort.stated.has(field)}
                    onPlace={headerSort.placeColumn}
                    onRemoveFromSort={headerSort.removeFromSort}
                    offers={readOffers(column.id)}
                    columnsReason={reason}
                    onChangeColumn={changeColumn}
                    interaction={interaction}
                    resizable={isResizable(column, position)}
                    bounds={readSizingBounds(layout.readDeclared(column.id))}
                    // Solved for every rendered column, in the same order.
                    width={assertInvariant(
                      geometry.widths.at(position),
                      "a solved width for every rendered column",
                    )}
                    labelId={`${baseId}-${column.id}`}
                    announce={announce}
                  />
                );
              })}
              {hasSettings ? (
                <SettingsCell
                  settings={settings}
                  menu={menu}
                  reserve={geometry.reserve}
                />
              ) : null}
            </tr>
          </thead>
          {virtualization === undefined ? (
            <TableBody
              entries={drawn.entries}
              renderEntry={drawn.renderEntry}
            />
          ) : (
            // Bounded by its range, the virtualized body draws at once.
            renderVirtualizedBody(virtualization, {
              entries: body.entries,
              renderEntry: body.renderEntry,
              rows: provider.rows,
              tracks: geometry.template,
            })
          )}
        </table>
        {footerDrawn ? (
          <div ref={footerBox} className="footer">
            {footer}
          </div>
        ) : null}
        {announcer}
      </div>
    </MessagesContext>
  );
}
