import { spellCommandHref } from "../clauses/index.js";
import type { BindingContext, FocusTarget } from "../machine/index.js";
import { createMachine } from "../machine/index.js";
import {
  areListsEqual,
  cycleSortTerm,
  placeSortTerm,
  type SortTerm,
} from "../query/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { resolveEffectiveOrdering } from "../source/index.js";
import type { SortChange, SortControls, SortPlace } from "./types.js";

/** A refused change, and the ordering it was refused over. */
type Refusal = {
  readonly field: string;
  readonly column: string | undefined;
  readonly reasons: readonly string[];
  readonly sort: readonly SortTerm[];
};

/** The panel's control that has focus, and the place of its term. */
type HeldControl = {
  readonly change: PanelChange;
  readonly place: number;
};

/** A change one of the panel's controls makes. */
type PanelChange = Extract<SortChange, { readonly kind: "move" | "remove" }>;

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

/** The three changes the panel offers of one term. */
const listPanelChanges = (field: string): readonly PanelChange[] => [
  { kind: "move", field, offset: -1 },
  { kind: "move", field, offset: 1 },
  { kind: "remove", field },
];

/** The id of the panel's control that makes a change. */
const spellControlId = (change: PanelChange): string => {
  if (change.kind === "remove") return `${change.field}:remove`;
  return `${change.field}:${change.offset === -1 ? "up" : "down"}`;
};

/** Whether the panel shows the control of a change, and it does something. */
const isOffered = (sort: readonly SortTerm[], change: PanelChange): boolean => {
  const place = sort.findIndex(({ field }) => field === change.field);
  if (place === -1) return false;
  return change.kind === "remove" || place + change.offset in sort;
};

/**
 * The controls to ask for focus once the ordering moved: the one that had
 * it, the term it was of, the term now in its place, the panel.
 */
const listFocusIds = (
  { change, place }: HeldControl,
  sort: readonly SortTerm[],
): readonly string[] => {
  if (sort.some(({ field }) => field === change.field)) {
    const ids = [spellControlId(change), `${change.field}:remove`, "panel"];
    return [...new Set(ids)];
  }
  const near = sort.at(Math.min(place, sort.length - 1));
  return near === undefined ? ["panel"] : [`${near.field}:remove`, "panel"];
};

/**
 * Create the machine of a table's ordering: what its headings and its sort
 * panel show, and the changes both make. It says what became of each
 * change, and keeps the reasons of a refused one until the ordering moves.
 *
 * @note Impure: commands write the query and speak through the announcer.
 *
 * @param context - The provider, and the root's words.
 * @returns The machine.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createSortControls<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(context: BindingContext<TFields, TRow>): SortControls {
  const { provider } = context;
  let { messages, names, announcer } = context;
  const group = provider.store.query;
  const declared = provider.capabilities.sort;
  let refusal: Refusal | null = null;
  let focus: FocusTarget | null = null;
  let held: HeldControl | null = null;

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
  /** A reason stands only over the ordering it was refused for. */
  const dropStaleRefusal = (): void => {
    if (refusal !== null && !areSortsEqual(refusal.sort, readSort())) {
      refusal = null;
    }
  };

  const holdControl = (change: PanelChange): HeldControl => ({
    change,
    place: readSort().findIndex(({ field }) => field === change.field),
  });
  const askFocus = (control: HeldControl): void => {
    focus = { kind: "first", ids: listFocusIds(control, readSort()) };
  };
  /** Take in a change made elsewhere, which can take the focused control. */
  const followFocus = (): void => {
    if (held === null) return;
    if (isOffered(readSort(), held.change)) {
      held = holdControl(held.change);
      return;
    }
    askFocus(held);
    held = null;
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

  const machine = createMachine({
    read: () => ({
      stated: readSort(),
      places: readPlaces(),
      summary: describe(readSort()),
      refusal:
        refusal === null
          ? null
          : {
              field: refusal.field,
              column: refusal.column,
              text: messages.sortRefused(refusal.reasons),
            },
      focus,
    }),
    follow: () =>
      group.state.subscribe(() => {
        dropStaleRefusal();
        followFocus();
        machine.publish();
      }),
    catchUp: () => {
      dropStaleRefusal();
      // Nobody has focus in a control that was not there.
      held = null;
      focus = null;
    },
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
      const pressed =
        change.kind === "move" || change.kind === "remove"
          ? holdControl(change)
          : null;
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
      if (pressed !== null) askFocus(pressed);
    }),
    spellHref: (change) =>
      machine.wasObserved()
        ? null
        : spellCommandHref(group, { kind: "setSort", sort: build(change) }),
    dismissRefusal: machine.command((): void => {
      refusal = null;
    }),
    arrive: machine.command((controlId: string): void => {
      const change = readSort()
        .flatMap(({ field }) => listPanelChanges(field))
        .find((one) => spellControlId(one) === controlId);
      held = change === undefined ? null : holdControl(change);
    }),
    leave: machine.command((): void => {
      held = null;
    }),
    focused: machine.command((): void => {
      focus = null;
    }),
  };
}
