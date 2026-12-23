import { spellCommandHref } from "../clauses/index.js";
import type { BindingContext } from "../machine/index.js";
import { createMachine } from "../machine/index.js";
import type { ReadonlyChannel } from "../observable/index.js";
import { hasDestinations } from "../provider/index.js";
import {
  areListsEqual,
  cycleSortTerm,
  placeSortTerm,
  type SortTerm,
} from "../query/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { resolveEffectiveOrdering } from "../source/index.js";
import readColumnField from "./readColumnField.js";
import type {
  ColumnBase,
  SortChange,
  SortControls,
  SortPlace,
} from "./types.js";

/** A refused change, and the ordering it was refused over. */
type Refusal = {
  readonly field: string;
  readonly column: string | undefined;
  readonly reasons: readonly string[];
  readonly sort: readonly SortTerm[];
};

const areSortsEqual = (
  a: readonly SortTerm[],
  b: readonly SortTerm[],
): boolean =>
  areListsEqual(
    a,
    b,
    (one, other) =>
      one.field === other.field && one.direction === other.direction,
  );

/** Each ordered field's place. */
const listPlaces = (
  terms: readonly SortTerm[],
): ReadonlyMap<string, SortPlace> =>
  new Map(
    terms.map(({ field, direction }, at) => [
      field,
      { direction, position: at + 1, count: terms.length },
    ]),
  );

/** One term past its neighbour, or the same list at an end of it. */
const moveTerm = (
  sort: readonly SortTerm[],
  field: string,
  offset: -1 | 1,
): readonly SortTerm[] => {
  const term = sort.find((one) => one.field === field);
  if (term === undefined) return sort;
  const place = Math.max(0, sort.indexOf(term) + offset);
  return sort.filter((one) => one !== term).toSpliced(place, 0, term);
};

/**
 * Create the machine of a table's ordering: what its headings show, and the
 * changes they make. It says what became of each change, and keeps the
 * reasons of a refused one until the ordering moves or its column is hidden.
 *
 * @note Impure: commands write the query and speak through the announcer.
 *
 * @param context - The provider, and the root's words.
 * @param config - `columns` is the state of the table's columns, such as
 * `createColumnControls` holds: the headings that show the ordering. A table
 * must give it, or no heading gets `aria-sort`; a control apart need not. It is
 * read as the machine is created, and followed while anyone observes.
 * Observing this machine does not observe that one: observe both, or a column
 * hidden elsewhere keeps its claim to `aria-sort`. Name the `column` in each
 * change too: a refusal without one outlives the column it was about.
 * @returns The machine.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createSortControls<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  {
    columns,
  }: {
    readonly columns?:
      | ReadonlyChannel<{ readonly shown: readonly ColumnBase[] }>
      | undefined;
  } = {},
): SortControls {
  const { provider } = context;
  let { messages, names, announcer } = context;
  const group = provider.store.query;
  const declared = provider.capabilities.sort;
  let refusal: Refusal | null = null;

  const readSort = (): readonly SortTerm[] => group.state.get().slice.sort;
  /** What orders the rows, in words. */
  const describe = (stated: readonly SortTerm[]): string => {
    const isStated = stated.length > 0;
    const terms = (isStated ? stated : declared.default).map(
      ({ field, direction }) =>
        messages.sortTerm({ name: names.readFieldLabel(field), direction }),
    );
    if (terms.length === 0) return messages.sortAbsent;
    return isStated
      ? messages.sortApplied(terms)
      : messages.sortDefaulted(terms);
  };
  /** The ordering a change makes of the one that applies. */
  const build = (change: SortChange): readonly SortTerm[] => {
    const sort = readSort();
    switch (change.kind) {
      case "cycle":
        return cycleSortTerm(sort, change.field, change.additive === true);
      case "place":
        return placeSortTerm(
          sort,
          change.field,
          change.direction,
          declared.terms,
        );
      case "move":
        return moveTerm(sort, change.field, change.offset);
      case "remove":
        return sort.filter(({ field }) => field !== change.field);
    }
  };
  const isLinked = (): boolean =>
    !machine.wasObserved() && hasDestinations(provider);
  const listShown = (): readonly ColumnBase[] => columns?.get().shown ?? [];
  /** Whether the column named is shown no more. */
  const isGone = (column: string | undefined): boolean =>
    columns !== undefined &&
    column !== undefined &&
    !listShown().some(({ id }) => id === column);
  /**
   * A reason stands only over the ordering it was refused for, and beside its
   * column: hidden, it goes for good, so showing the column again brings back
   * none nobody asked for.
   */
  const dropStaleRefusal = (): void => {
    if (refusal === null) return;
    const { column, sort } = refusal;
    if (isGone(column) || !areSortsEqual(sort, readSort())) refusal = null;
  };

  /** The places read last, kept while the ordering in force is the same. */
  let placed: {
    readonly terms: readonly SortTerm[];
    readonly places: ReadonlyMap<string, SortPlace>;
  } = { terms: [], places: new Map() };
  const readPlaces = (): ReadonlyMap<string, SortPlace> => {
    const { terms } = resolveEffectiveOrdering(
      group.state.get().slice,
      declared,
    );
    if (!areSortsEqual(terms, placed.terms)) {
      placed = { terms, places: listPlaces(terms) };
    }
    return placed.places;
  };

  /** The first column that shows the field the rows are ordered by first. */
  const findPrimary = (): string | null => {
    const places = readPlaces();
    const claims = (column: ColumnBase): boolean =>
      places.get(readColumnField(column))?.position === 1;
    return listShown().find(claims)?.id ?? null;
  };

  const machine = createMachine({
    read: () => ({
      linked: isLinked(),
      stated: readSort(),
      places: readPlaces(),
      primary: findPrimary(),
      summary: describe(readSort()),
      refusal:
        refusal === null
          ? null
          : {
              field: refusal.field,
              column: refusal.column,
              text: messages.sortRefused(refusal.reasons),
            },
    }),
    follow: () => {
      const hear = (): void => {
        dropStaleRefusal();
        machine.publish();
      };
      const stopQuery = group.state.subscribe(hear);
      const stopColumns = columns?.subscribe(hear);
      return () => {
        stopQuery();
        stopColumns?.();
      };
    },
    catchUp: dropStaleRefusal,
    rest: () => {},
  });

  return {
    state: machine.state,
    observe: machine.observe,
    update: machine.command((next) => {
      messages = next.messages ?? messages;
      names = next.names ?? names;
      announcer = next.announcer ?? announcer;
    }),
    change: machine.command((change: SortChange): void => {
      if (isGone(change.column)) return;
      const refusals = group.setSort(build(change));
      const sort = readSort();
      if (refusals.length > 0) {
        const reasons = refusals.map(({ reason }) => reason);
        refusal = { field: change.field, column: change.column, reasons, sort };
        announcer.announce(messages.sortRefused(reasons), "sort-refusal");
        return;
      }
      refusal = null;
      announcer.announce(describe(sort), "ordering");
    }),
    spellHref: (change) =>
      machine.wasObserved() || isGone(change.column)
        ? null
        : spellCommandHref(group, { kind: "setSort", sort: build(change) }),
    dismissRefusal: machine.command((): void => {
      refusal = null;
    }),
  };
}
