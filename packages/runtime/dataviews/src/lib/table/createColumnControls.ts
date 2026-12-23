import {
  areSizingsEqual,
  type ColumnSizing,
  createColumnLayout,
  createGridInteraction,
} from "../geometry/index.js";
import {
  type BindingContext,
  createMachine,
  type FocusTarget,
  keepContent,
} from "../machine/index.js";
import { areFieldsEqual } from "../observable/index.js";
import {
  createMemoryPresentation,
  hideColumn,
  type JsonValue,
  moveColumn,
  type PreferencePatch,
  resolveColumnArrangement,
  showColumn,
  spellColumnArrangement,
  type ViewPresentation,
} from "../presentation/index.js";
import { hasDestinations, watchDestinations } from "../provider/index.js";
import { areListsEqual } from "../query/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { QueryState } from "../store/index.js";
import { spellTableId } from "../wire/index.js";
import assertOneRowHeader from "./assertOneRowHeader.js";
import { DEFAULT_SIZING, UNNAMED_TABLE } from "./constants.js";
import listHeadingMenu from "./listHeadingMenu.js";
import listSettingItems from "./listSettingItems.js";
import readColumnField from "./readColumnField.js";
import type {
  ArrangedSetting,
  ColumnBase,
  ColumnChange,
  ColumnControls,
  ColumnControlsConfig,
  ColumnHeading,
  ColumnOffer,
} from "./types.js";

/** The base a relative address is read against; only its path is kept. */
const HREF_BASE = "http://localhost";

/** What each change writes to the arrangement, or null where it does nothing. */
const COLUMN_COMMANDS: Readonly<
  Record<
    ColumnChange,
    (config: Parameters<typeof hideColumn>[0]) => PreferencePatch | null
  >
> = {
  hide: hideColumn,
  show: showColumn,
  "move-left": (config) => moveColumn({ ...config, offset: -1 }),
  "move-right": (config) => moveColumn({ ...config, offset: 1 }),
};

/** An arrangement with a patch applied: a key set to undefined is gone. */
const applyPatch = (
  presentation: ViewPresentation,
  patch: PreferencePatch,
): ViewPresentation =>
  Object.fromEntries(
    Object.entries({ ...presentation, ...patch }).filter(
      (entry): entry is [string, JsonValue] => entry[1] !== undefined,
    ),
  );

/** Half of a character, which no key can be spelled with. */
const LONE_SURROGATE = /\p{Surrogate}/u;

/**
 * What is said of each column, kept while it says the same: the whole list,
 * one column's, or a part of that. The columns themselves are compared by
 * identity, since they may hold a framework's own objects.
 */
const keepByColumn = <TSaid extends { readonly column: ColumnBase }>(
  previous: readonly TSaid[],
  next: readonly TSaid[],
): readonly TSaid[] => {
  const held = new Map(previous.map((said) => [said.column.id, said]));
  const kept = next.map((said) => {
    const last = held.get(said.column.id);
    if (last === undefined) return said;
    const { column } = said;
    return keepContent(
      last.column === column ? last : { ...last, column },
      said,
    );
  });
  return areListsEqual(previous, kept, Object.is) ? previous : kept;
};

/** What a table's id and columns come to, worked out once for each. */
const readTable = <TColumn extends ColumnBase>(
  table: string | undefined,
  columns: readonly TColumn[],
) => {
  assertOneRowHeader(columns);
  if (table !== undefined && LONE_SURROGATE.test(table)) {
    throw new Error(
      "a table takes a well-formed id: a lone surrogate names no key",
    );
  }
  return {
    isNamed: table !== undefined && table !== "",
    id: table || UNNAMED_TABLE,
    // What heads the row is never hidden, whatever it declares: the row's
    // name would go with it. The column itself is handed on as it came.
    columns: columns.map((column) => ({
      id: column.id,
      hideable: column.rowHeader !== true && column.hideable !== false,
      column,
    })),
    sizings: columns.map(
      ({
        id,
        sizing = DEFAULT_SIZING,
      }): {
        readonly id: string;
        readonly sizing: ColumnSizing;
      } => ({ id, sizing }),
    ),
  };
};

/**
 * Create the machine of a table's columns: which show, in what order, how
 * wide, and the changes a heading's menu and the settings menu make. A named
 * table's arrangement is the provider's preferences, which links and views
 * carry; without a name it is kept apart, for as long as the machine is.
 *
 * @note Impure: commands write the preferences and speak through the
 * announcer.
 *
 * @param context - The provider, and the root's words.
 * @param config - The table's id, its columns and how to say a heading.
 * @returns The machine.
 * @throws When two columns share an id or two head the row, or the table's
 * id is not well-formed.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createColumnControls<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TWords,
  TColumn extends ColumnBase,
>(
  context: BindingContext<TFields, TRow, TWords>,
  config: ColumnControlsConfig<TColumn, TWords>,
): ColumnControls<TColumn, TWords> {
  const { store, views, capabilities, collection } = context.provider;
  let { messages, names, announcer } = context;
  let current = config;
  let table = readTable(config.table, config.columns);
  let focus: FocusTarget | null = null;
  /** Where an unnamed table keeps its arrangement. */
  const own = config.preferences ?? createMemoryPresentation();

  const readPreferences = () => (table.isNamed ? store.preferences : own);
  const readPresentation = (): ViewPresentation =>
    readPreferences().state.get().presentation;
  const buildGeometry = () => {
    const layout = createColumnLayout({
      table: table.id,
      columns: table.sizings,
      presentation: readPreferences(),
    });
    return {
      layout: layout.state,
      interaction: createGridInteraction(layout),
    };
  };
  let geometry = buildGeometry();
  /** Stops watching the geometry in force, while anyone observes. */
  let stopGeometry: (() => void) | null = null;

  const arrange = () =>
    resolveColumnArrangement(table.id, table.columns, readPresentation());
  const listShown = (): readonly TColumn[] =>
    arrange()
      .filter(({ hidden }) => !hidden)
      .map(({ column }) => column.column);
  const plan = (columnId: string, change: ColumnChange) =>
    COLUMN_COMMANDS[change]({
      table: table.id,
      columns: table.columns,
      presentation: readPresentation(),
      id: columnId,
    });
  const readScope = () =>
    ({ at: `preferences.table.${spellTableId(table.id)}` }) as const;
  const say = (column: TColumn, write: (heading: string) => string): void =>
    announcer.announce(current.sayHeading(column, write));

  /**
   * Whether the view a link opened is still being read: until it is, a
   * change would be written to an arrangement about to be replaced.
   */
  const isWaiting = (): boolean => {
    const opened = store.query.state.get().view;
    const state = views?.state.get();
    return (
      table.isNamed &&
      opened !== null &&
      (state?.listing.status === "pending" ||
        state?.listing.status === "failed") &&
      state.current?.id !== opened
    );
  };

  let shown: readonly TColumn[] = [];
  /** What a column takes in the arrangement in force. */
  const readOffer = (
    column: TColumn,
    hidden: boolean,
    hideable: boolean,
  ): ColumnOffer => {
    const place = shown.indexOf(column);
    return {
      hideable,
      changes: {
        hide: !hidden && hideable && shown.length > 1,
        show: hidden,
        "move-left": place > 0,
        "move-right": place !== -1 && place < shown.length - 1,
      },
    };
  };
  let settings: readonly ArrangedSetting<TColumn>[] = [];
  /** Every column's setting, each kept while what it says is the same. */
  const readSettings = (): readonly ArrangedSetting<TColumn>[] => {
    const next = arrange().map(
      ({ column: { column, hideable }, hidden }): ArrangedSetting<TColumn> => ({
        column,
        hidden,
        items: listSettingItems({
          ...readOffer(column, hidden, hideable),
          id: column.id,
          hidden,
          isWaiting: isWaiting(),
          messages,
        }),
      }),
    );
    return keepByColumn(settings, next);
  };

  /** The record types a field applies to, in words; null where every one. */
  const describeTypes = (field: string): string | null => {
    const { types, schema } = collection;
    const scope = schema.findField(field)?.appliesTo;
    if (types === null || scope === undefined) return null;
    return messages.columnAppliesTo({
      types: scope.map((type) => names.readOptionLabel(types.field, type)),
    });
  };
  const isOrderable = (field: string): boolean =>
    capabilities.sort.terms !== 0 && capabilities.sort.fields.includes(field);
  let headings: readonly ColumnHeading<TColumn>[] = [];
  /** Every shown column's heading, each kept as its setting is. */
  const readHeadings = (): readonly ColumnHeading<TColumn>[] => {
    const { sort } = store.query.state.get().slice;
    const next = arrange()
      .filter(({ hidden }) => !hidden)
      .map(({ column: { column, hideable } }): ColumnHeading<TColumn> => {
        const offer = readOffer(column, false, hideable);
        const field = readColumnField(column);
        const sortable = column.sortable === true && isOrderable(field);
        return {
          column,
          field,
          sortable,
          // The last shown is the one that cannot move right.
          resizable: column.resizable === true && offer.changes["move-right"],
          appliesTo: describeTypes(field),
          menu: listHeadingMenu({
            ...offer,
            id: column.id,
            field,
            sortable,
            isStated: sort.some((term) => term.field === field),
            isWaiting: isWaiting(),
            messages,
          }),
        };
      });
    return keepByColumn(headings, next);
  };

  const destinations = watchDestinations(context.provider);
  /** The address of the query as it stands, spelled last. */
  let address: {
    readonly query: QueryState;
    readonly ticks: number;
    readonly href: string | null;
  } | null = null;
  /** The query's address, spelled once for every link a menu offers. */
  const readAddress = (): string | null => {
    const query = store.query.state.get();
    const ticks = destinations.get();
    if (address?.query !== query || address.ticks !== ticks) {
      const { slice, window } = query;
      const href = store.query.spellHref({ slice, window });
      address = { query, ticks, href };
    }
    return address.href;
  };

  const isLinked = (): boolean =>
    table.isNamed &&
    !machine.wasObserved() &&
    hasDestinations(context.provider);

  const machine = createMachine({
    read: () => {
      const showing = listShown();
      shown = areListsEqual(shown, showing, Object.is) ? shown : showing;
      settings = readSettings();
      headings = readHeadings();
      return {
        shown,
        headings,
        settings,
        resettable: table.isNamed && store.listChanges(readScope()).length > 0,
        waiting: isWaiting() ? messages.columnsPending : null,
        linked: isLinked(),
        geometry,
        focus,
      };
    },
    // Each member keeps itself above, a column always whole.
    keep: (previous, next) =>
      areFieldsEqual(previous, next) ? previous : next,
    follow: () => {
      const stops = [
        store.preferences.state,
        own.state,
        store.query.state,
        ...(views === null ? [] : [views.state]),
      ].map((channel) => channel.subscribe(machine.publish));
      stopGeometry = geometry.interaction.observe();
      return () => {
        for (const stop of stops) stop();
        stopGeometry?.();
        stopGeometry = null;
      };
    },
    catchUp: () => {
      focus = null;
    },
    rest: () => {},
  });

  /** Say a column is hidden, and ask for focus on the headings around it. */
  const finishHiding = (column: TColumn, before: readonly TColumn[]): void => {
    const at = before.indexOf(column);
    const near = [
      ...before.slice(at + 1),
      ...before.slice(0, at).reverse(),
    ].map(({ id }) => `heading:${id}`);
    focus = { kind: "first", ids: [...near, "settings"] };
    say(column, messages.columnHidden);
  };

  return {
    state: machine.state,
    observe: machine.observe,
    update: machine.command((next) => {
      const taken = {
        table: "table" in next ? next.table : current.table,
        columns: next.columns ?? current.columns,
        sayHeading: next.sayHeading ?? current.sayHeading,
      };
      // First, so columns it refuses change nothing.
      const read = readTable(taken.table, taken.columns);
      const isSameGeometry =
        read.id === table.id &&
        read.isNamed === table.isNamed &&
        areListsEqual(
          read.sizings,
          table.sizings,
          (one, other) =>
            one.id === other.id && areSizingsEqual(one.sizing, other.sizing),
        );
      messages = next.messages ?? messages;
      names = next.names ?? names;
      announcer = next.announcer ?? announcer;
      current = taken;
      table = read;
      if (isSameGeometry) return;
      geometry = buildGeometry();
      if (stopGeometry === null) return;
      stopGeometry();
      stopGeometry = geometry.interaction.observe();
    }),
    change: machine.command((columnId: string, change: ColumnChange): void => {
      const declared = table.columns.find(({ id }) => id === columnId);
      if (declared === undefined) return;
      const { column, hideable } = declared;
      const before = listShown();
      const patch = plan(columnId, change);
      if (patch === null) {
        if (change === "hide" && !hideable) {
          say(column, messages.columnAlwaysShown);
        }
        return;
      }
      readPreferences().arrange(patch);
      if (change === "hide") {
        finishHiding(column, before);
        return;
      }
      const after = listShown();
      const position = after.indexOf(column) + 1;
      const word =
        change === "show" ? messages.columnShown : messages.columnMoved;
      say(column, (name) => word({ name, position, total: after.length }));
    }),
    reset: machine.command((): void => {
      if (table.isNamed && store.reset(readScope())) {
        announcer.announce(messages.tableSettingsReset);
      }
    }),
    spellHref: (change) => {
      if (!table.isNamed || machine.wasObserved()) return null;
      const href = readAddress();
      if (href === null) return null;
      const patch =
        change === "reset" ? null : plan(change.column, change.change);
      if (change !== "reset" && patch === null) return null;
      const { pathname, searchParams } = new URL(href, HREF_BASE);
      const spelled = spellColumnArrangement({
        table: table.id,
        params: searchParams,
        columns: table.columns,
        presentation:
          patch === null ? null : applyPatch(readPresentation(), patch),
      });
      return `${pathname}?${spelled}`;
    },
    focused: machine.command((): void => {
      focus = null;
    }),
  };
}
