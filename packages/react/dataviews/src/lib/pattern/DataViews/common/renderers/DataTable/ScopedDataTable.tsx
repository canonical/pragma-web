import type {
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  assertColumnsOver,
  assertInvariant,
  describeStatus,
  isDataViewsProvider,
  listDisplayEntries,
  readApplicability,
  readSizingBounds,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import {
  type CSSProperties,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import {
  DataLabelsContext,
  MessagesContext,
} from "../../../../../common/index.js";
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
import { headFields, readFieldName } from "../../../../../utils/index.js";
import { VIRTUALIZED } from "../../../../../virtualization/constants.js";
import type {
  DataTableVirtualization,
  EntryRenderer,
  VirtualizedBodyProps,
} from "../../../../../virtualization/types.js";
import {
  HeaderCell,
  Row,
  SelectAllCell,
  SettingsCell,
  StatusRow,
  TableBody,
} from "./common/index.js";
import { areColumnModelsEqual } from "./common/utils/index.js";
import {
  useColumnManagement,
  useHeaderSort,
  useTableGeometry,
  useTabStop,
} from "./hooks/index.js";
import type { ScopedDataTableProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css";

/** The root: one border around the table. */
const componentCssClassName = "ds data-table";

/**
 * `dense` is the design system's own density class: it sets the channel the
 * stylesheet reads for row height and cell padding, so the table is dense
 * wherever it sits.
 */
const tableCssClassName = "table dense";

/** The root has no attachment of its own: only the caller's ref takes it. */
const attachNothing = (): undefined => undefined;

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
 * @note Impure: observes the provider and the grid interaction while
 * mounted.
 */
export default function ScopedDataTable<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider,
  columns: declaredColumns,
  label,
  selectable = false,
  getRowLabel,
  renderStatus,
  virtualization,
  settings,
  messages,
  names,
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
      "DataViewsTable requires a provider created by createDataViewsProvider",
    );
  }
  const hasSettings = isValidElement(settings);
  if (hasSettings && (id === undefined || id === "")) {
    throw new Error(
      "DataViewsTable takes an id with settings: its settings are kept under it",
    );
  }
  assertColumnsOver(declaredColumns, provider.collection, "DataViewsTable");
  // Each column headed, by its own header or its field's label.
  const columns = useMemo(
    () => headFields(declaredColumns, names),
    [declaredColumns, names],
  );
  // Observed for as long as the table is mounted: a standalone table is a
  // mount that reads the provider, and the ref-count makes a table inside
  // a root that already observes cost nothing.
  useEffect(() => provider.observe(), [provider]);
  const readFieldApplicability = useCallback(
    (field: string, row: TRow) => readApplicability(provider, field, row),
    [provider],
  );
  const baseId = useId();
  const hydrated = useIsHydrated();

  // The columns as the machine arranges them: their visibility and places,
  // as the menus offer them and every change to them is announced, and their
  // geometry. The header row takes the focus a hidden column's own controls
  // leave.
  const headerRow = useRef<HTMLTableRowElement>(null);
  const {
    columns: arranged,
    shown: rendered,
    headings,
    geometry: { layout, interaction },
    settings: columnSettings,
    resettable,
    waiting,
    linked,
    changeColumn,
    resetColumns,
    spellHref,
  } = useColumnManagement(
    { provider, messages, names, announce },
    columns,
    headerRow,
    { id },
  );
  // Keyed on content, not on identity: a caller's inline `header` node must
  // not cost anyone a row scope or a solved width.
  const model = useStableValue(rendered, areColumnModelsEqual);

  const fields = useMemo<readonly string[]>(
    () => model.map(readFieldName),
    [model],
  );
  const columnIds = useMemo(() => model.map(({ id }) => id), [model]);

  const geometry = useTableGeometry(layout, interaction, columnIds);
  const { declared } = layout.get();
  const scopes = useRowScopes(provider, fields);
  const query = useDataViewsValue(provider.store.query.state);
  const result = useDataViewsValue(provider.store.result.state);
  // The core's answer, held at one reference while it says the same thing,
  // so the entries are listed again only when a row identity or the status
  // changes.
  const status = useStableValue(
    resolveDisplayStatus(query, result),
    areDisplayStatusesEqual,
  );
  const ids = useDataViewsValue(scopes.ids);
  // The core decides what the body shows: the status row first, then the
  // rows where the status keeps them.
  const entries = useMemo(
    () => listDisplayEntries({ rowIds: ids, status }),
    [ids, status],
  );
  // Busy while a request is in flight, and only then: the root says so
  // over retained rows as over none.
  const busy = result.pendingRequestId !== null;

  // The header row's sort: the ordering in force and what each column shows
  // of it, the column that claims it, refusals, no-JS destinations, and the
  // actions every header shares, each announcing what it did.
  const headerSort = useHeaderSort(
    { provider, messages, names, announce },
    arranged,
  );

  // One value while none of it changes, so a frame of a resize re-renders
  // no settings menu.
  const menu = useMemo<SettingsMenuFacts>(
    () => ({
      settings: columnSettings,
      resettable,
      reason: waiting,
      hydrated,
      linked,
      onChange: changeColumn,
      onReset: resetColumns,
      spellHref,
    }),
    [
      columnSettings,
      resettable,
      waiting,
      hydrated,
      linked,
      changeColumn,
      resetColumns,
      spellHref,
    ],
  );

  // The caller's ref, held behind one identity, so a ref rebuilt per render
  // never re-attaches the root.
  const attachRoot = useMergedRef(attachNothing, { ref });
  // The table's own container ref: the solver measures it.
  const attachTable = useMergedRef(geometry.attach);

  // The messages' words for a status, unless the caller renders its own.
  const describe = useCallback(
    (shown: DisplayStatus) =>
      describeStatus(shown, messages, { noun: names.noun }),
    [messages, names],
  );
  const statusRenderer = renderStatus ?? describe;
  // Held behind one identity: a status renderer written inline must not
  // re-render every row.
  const showStatus = useStableCallback(statusRenderer);
  // While a status shows, the latest renderer, so a new one is shown at
  // once; otherwise the held one, which re-renders nothing.
  const renderer = status === null ? showStatus : statusRenderer;

  // The table is a tab stop only where nothing inside is; before scripts run
  // only a sort and the settings menu are links.
  const tabIndex = useTabStop(
    headerRow,
    headerSort.linked &&
      (settings?.type === DataTableSettingsMenu ||
        headings.some(({ sortable }) => sortable)),
  );

  // The tracks a row renders: selection, the columns, the settings cell.
  const tracks = Number(selectable) + rendered.length + Number(hasSettings);

  // One renderer for either body, held while what it closes over holds:
  // the bodies key, place and measure rows without knowing them.
  const renderEntry = useCallback<EntryRenderer>(
    (entry, placement) =>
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
          channels={scopes.readRow(entry.rowId)}
          columns={rendered}
          selectable={selectable}
          getRowLabel={getRowLabel}
          readApplicability={readFieldApplicability}
        />
      ),
    [
      renderer,
      provider,
      scopes,
      rendered,
      selectable,
      getRowLabel,
      readFieldApplicability,
      tracks,
    ],
  );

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
      <DataLabelsContext value={names}>
        <div
          {...rest}
          ref={attachRoot}
          className={[componentCssClassName, className]
            .filter(Boolean)
            .join(" ")}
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
                    selection={provider.store.selection}
                    ids={scopes.ids}
                    reserve={geometry.reserve}
                  />
                ) : null}
                {headings.map((heading, position) => {
                  const { column, field, sortable } = heading;
                  const { refusal } = headerSort;
                  return (
                    <HeaderCell
                      key={column.id}
                      heading={heading}
                      precedence={headerSort.places.get(field) ?? null}
                      primary={column.id === headerSort.primary}
                      // Spelled only while it is rendered: once scripts take over
                      // the header is a button, and nothing reads a destination.
                      destination={
                        sortable && !hydrated
                          ? headerSort.spellHref({
                              kind: "cycle",
                              column: column.id,
                              field,
                            })
                          : null
                      }
                      hydrated={hydrated}
                      reason={
                        refusal?.column === column.id ? refusal.text : null
                      }
                      onClearRefusal={headerSort.clearRefusal}
                      onSort={headerSort.change}
                      columnsReason={waiting}
                      onChangeColumn={changeColumn}
                      interaction={interaction}
                      bounds={readSizingBounds(
                        assertInvariant(
                          declared[column.id],
                          "the layout declares every rendered column",
                        ),
                      )}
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
              <TableBody entries={entries} renderEntry={renderEntry} />
            ) : (
              renderVirtualizedBody(virtualization, {
                entries,
                renderEntry,
                result: provider.store.result.state,
                tracks: geometry.template,
              })
            )}
          </table>
          {announcer}
        </div>
      </DataLabelsContext>
    </MessagesContext>
  );
}
