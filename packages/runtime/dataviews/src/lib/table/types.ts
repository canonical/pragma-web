/**
 * The table's controls as data: its ordering, its columns and their
 * arrangement, and the edge of one column as it moves.
 */

import type {
  ColumnLayoutState,
  ColumnSizing,
  GridInteraction,
  SizingBounds,
} from "../geometry/index.js";
import type { KeyPress } from "../keyboard/index.js";
import type { FocusCommands, FocusState, Machine } from "../machine/index.js";
import type { ReadonlyChannel } from "../observable/index.js";
import type { DeclaredColumn, Presentation } from "../presentation/index.js";
import type { SortDirection, SortTerm } from "../query/index.js";
import type { FieldNameOf, SchemaFieldDefinition } from "../schema/index.js";

/**
 * A change to the ordering, by field.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SortChange = {
  /**
   * The column whose heading asked, which a refusal carries back: two columns
   * can show one field, and the reason belongs beside the one pressed. For
   * one shown no more, the change does nothing.
   */
  readonly column?: string | undefined;
} & (
  | {
      /** What activating a heading does. */
      readonly kind: "cycle";
      readonly field: string;
      /** Shift was held: keep the other terms. */
      readonly additive?: boolean | undefined;
    }
  | {
      readonly kind: "place";
      readonly field: string;
      readonly direction: SortDirection;
    }
  | {
      readonly kind: "move";
      readonly field: string;
      readonly offset: -1 | 1;
    }
  | { readonly kind: "remove"; readonly field: string }
);

/**
 * Where a field stands in the ordering in force.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SortPlace = {
  readonly direction: SortDirection;
  /** From one. */
  readonly position: number;
  readonly count: number;
};

/** The ordering, as whatever shows it reads it. */
type SortState = {
  /**
   * Whether `spellHref` leads anywhere: over an address, until the machine is
   * observed. Observing publishes it as false, so links give way to buttons.
   */
  readonly linked: boolean;
  /** The reader's own terms, or none. */
  readonly stated: readonly SortTerm[];
  /** The ordering in force: the reader's, else the source's. */
  readonly places: ReadonlyMap<string, SortPlace>;
  /** What orders the rows, in words. */
  readonly summary: string;
  /** Why the last change of a field did nothing, while that ordering holds. */
  readonly refusal: {
    readonly field: string;
    /** The column the change named, if it named one. */
    readonly column?: string | undefined;
    readonly text: string;
  } | null;
};

/** What changes the ordering. */
type SortCommands = {
  /** Change the ordering and say what became of it. */
  readonly change: (change: SortChange) => void;
  /** Where that change leads, on page one; null unless `linked`. */
  readonly spellHref: (change: SortChange) => string | null;
  readonly dismissRefusal: () => void;
};

/**
 * The ordering, as a table's headings show it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SortControls = Machine<
  SortState & {
    /**
     * The one column whose heading carries `aria-sort`: the first shown of
     * the field that orders the rows first. Null when none shows it, and
     * without columns.
     */
    readonly primary: string | null;
  }
> &
  SortCommands;

/**
 * The ordering, as the sort panel shows it. After "move" or "remove" it asks
 * for focus on the first control left of the panel, by these ids:
 * `<field>:up`, `<field>:down`, `<field>:remove`, and "panel". `arrive` takes
 * the same ids.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SortPanel = Machine<SortState & FocusState> &
  SortCommands &
  FocusCommands & {
    /**
     * Focus is on a control of the panel. If the ordering moves elsewhere and
     * takes that control, `focus` asks for the one that takes its place, and
     * for none once `leave` said that focus left the panel.
     */
    readonly arrive: (controlId: string) => void;
    /**
     * Focus left the panel. A request already waiting is kept: a control that
     * a change removes can report the loss of focus before the request is
     * handled.
     */
    readonly leave: () => void;
  };

/**
 * One change to one column. Left is one place earlier in the order, and right
 * one later, whichever way the page is written.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ColumnChange = "hide" | "show" | "move-left" | "move-right";

/**
 * A column as the core reads it: everything but what it draws. Each binding
 * adds its own heading and cell.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ColumnBase = DeclaredColumn & {
  readonly field?: string | undefined;
  readonly sizing?: ColumnSizing | undefined;
  readonly sortable?: boolean | undefined;
  readonly resizable?: boolean | undefined;
  /** At most one: it names each row and is never hidden. */
  readonly rowHeader?: boolean | undefined;
};

/**
 * One item of a heading's menu: its words, and the change that choosing it
 * makes, for `change` of the machine the list belongs to.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MenuItem<TChange> = {
  /** Its own among the menu's items. */
  readonly id: string;
  readonly label: string;
  /** It stays in its place, and cannot be chosen now. */
  readonly disabled: boolean;
  readonly change: TChange;
};

/**
 * One item of the settings menu. Its words name the column, so it writes them
 * around the heading: `write(label)`, or a node put in its place.
 *
 * Another control, such as a checkbox or a drag, finds its item by `change`,
 * never by place: `kind` and `disabled` say whether that change can be made.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SettingItem = Omit<MenuItem<ColumnChange>, "label"> & {
  /**
   * "always-shown" is the hiding of a column that may never be hidden: it
   * changes nothing, and choosing it says why.
   */
  readonly kind: "change" | "always-shown";
  readonly write: (heading: string) => string;
};

/**
 * The heading of one shown column, all but its own content.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ColumnHeading<TColumn extends ColumnBase = ColumnBase> = {
  readonly column: TColumn;
  /** The field the ordering knows it by: its own, else its id. */
  readonly field: string;
  /** Whether activating it sorts: the column asks for it, and the source can. */
  readonly sortable: boolean;
  /**
   * Whether its trailing edge moves. Never the last column's, which is the
   * table's own edge. While `waiting` stands no width can change: keep the
   * handle's place, and draw it after.
   */
  readonly resizable: boolean;
  /** The record types its field applies to, in words; null where every one. */
  readonly appliesTo: string | null;
  /**
   * Its menu, where there is anything to do: the ordering's items, for
   * `change` of `SortControls`, then the column's own. Draw `waiting` above
   * them while it stands.
   */
  readonly menu: {
    readonly sort: readonly MenuItem<SortChange>[];
    readonly column: readonly MenuItem<ColumnChange>[];
  } | null;
};

/** What one column takes, which its items are listed from. */
export type ColumnOffer = {
  /**
   * Whether it may be hidden at all: not where it heads the row, nor where it
   * declares `hideable: false`.
   */
  readonly hideable: boolean;
  /** What each change would do now: false where it would do nothing. */
  readonly changes: Readonly<Record<ColumnChange, boolean>>;
};

/** What names a column: its field, or an id of its own; never neither. */
export type ColumnIdentity<TFields extends readonly SchemaFieldDefinition[]> =
  | {
      readonly field: FieldNameOf<TFields>;
      readonly id?: string | undefined;
    }
  | { readonly id: string; readonly field?: undefined };

/**
 * One declared column as the arrangement in force places it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ArrangedSetting<TColumn extends ColumnBase> = {
  readonly column: TColumn;
  readonly hidden: boolean;
  /**
   * What the settings menu lists for the column, in order: "hide", or "show"
   * where it is hidden, then its moves.
   */
  readonly items: readonly SettingItem[];
};

/**
 * What `createColumnControls` takes beside the context.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ColumnControlsConfig<TColumn extends ColumnBase, TWords> = {
  /** The table's id. Without one, its columns are kept for the mount only. */
  readonly table?: string | undefined;
  /**
   * Where a table without an id keeps its arrangement, read as the machine is
   * created: a binding that creates one for each provider hands each the same.
   * Left out, the arrangement goes with the machine.
   */
  readonly preferences?: Pick<Presentation, "state" | "arrange"> | undefined;
  readonly columns: readonly TColumn[];
  /**
   * Put a column's heading into a sentence: `(column, write) => write(label)`,
   * or the node a binding makes of it where a heading may be one.
   */
  readonly sayHeading: (
    column: TColumn,
    write: (heading: string) => string,
  ) => TWords;
};

/**
 * The table's columns: which show, in what order, how wide, and the changes
 * each takes. Hiding one asks for focus on the first left of the headings
 * that stood around it, by `heading:<id>`, then on "settings". The geometry
 * is replaced when new columns declare other widths, so read it from the
 * state.
 *
 * `focused()` publishes, as the request goes. A binding that rebuilds its
 * headings on each publication would lose the focus it just placed: keep the
 * elements of the columns that stay.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ColumnControls<
  TColumn extends ColumnBase = ColumnBase,
  TWords = string,
> = Machine<
  {
    /** The columns shown, in order. */
    readonly shown: readonly TColumn[];
    /** Their headings, in the same order. */
    readonly headings: readonly ColumnHeading<TColumn>[];
    /** Every declared column, hidden ones too. */
    readonly settings: readonly ArrangedSetting<TColumn>[];
    /** Whether a reset would change anything. */
    readonly resettable: boolean;
    /** Why nothing can change yet, in words, or null. */
    readonly waiting: string | null;
    /**
     * Whether `spellHref` leads anywhere: for a table with an id, over an
     * address, until the machine is observed. Observing publishes it as
     * false, so links give way to buttons.
     */
    readonly linked: boolean;
    /** The widths, their live preview, and the commands that move an edge. */
    readonly geometry: {
      readonly layout: ReadonlyChannel<ColumnLayoutState>;
      readonly interaction: GridInteraction;
    };
  } & FocusState,
  ColumnControlsConfig<TColumn, TWords>,
  TWords
> &
  FocusCommands & {
    readonly change: (columnId: string, change: ColumnChange) => void;
    readonly reset: () => void;
    /**
     * Where a change, or "reset", leads; null unless `linked`, and for a
     * change that would do nothing.
     */
    readonly spellHref: (
      change:
        | { readonly column: string; readonly change: ColumnChange }
        | "reset",
    ) => string | null;
  };

/** What `createColumnResize` moves, and what it reads as it does. */
export type ColumnResizeConfig = {
  readonly column: string;
  readonly interaction: GridInteraction;
  /** The column as it is drawn, read as each gesture needs it. */
  readonly read: () => {
    readonly width: number;
    readonly bounds: SizingBounds;
    readonly direction: NonNullable<KeyPress["direction"]>;
  };
  /** Say how placing works, once it starts. */
  readonly onPlacing?: (() => void) | undefined;
  /**
   * Run a preview as the browser next draws; its answer calls it off. Moves
   * between two frames are then one preview, at the last position. Left out,
   * each move previews at once.
   */
  readonly requestFrame?: ((run: () => void) => () => void) | undefined;
};

/**
 * Dragging, placing or nudging one column's edge, from plain numbers. It
 * holds the rules: a step of 16 pixels, a press that moved under 8 is a
 * click, the sign in right-to-left text, and the widths allowed. It follows
 * nothing by itself, so it is no `Machine` and has nothing to observe; the
 * width while it moves is the interaction's.
 *
 * What needs the page stays with the binding: listening for moves while
 * "dragging", and for the next press while "placing". That press counts
 * inside the header row, or level with it past the row's end; it is kept from
 * the page, and so is the click that follows it, or placing over a heading
 * would sort by it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ColumnResize = {
  /** "placing": a click on the handle; the next press decides the width. */
  readonly state: ReadonlyChannel<"idle" | "dragging" | "placing">;
  /** A press on the handle. While placing, it ends that. */
  readonly pointerDown: (x: number) => void;
  /** Tell it every move: one that leaves the slop and returns is a drag. */
  readonly pointerMove: (x: number) => void;
  readonly pointerUp: (x: number) => void;
  /**
   * The next press while placing: how far from the column's leading edge it
   * landed in the header row, or null anywhere else, which ends placing.
   */
  readonly place: (width: number | null) => void;
  /** True when the key moved the edge, or stopped moving it. */
  readonly press: (press: Pick<KeyPress, "key">) => boolean;
  /** The pointer was lost, focus left the heading, or the handle goes. */
  readonly cancel: () => void;
};
