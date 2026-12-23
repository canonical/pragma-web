import { assertInvariant } from "../assertion/index.js";
import { listFieldConjuncts } from "../clauses/index.js";
import type { KeyPress } from "../keyboard/index.js";
import {
  type BindingContext,
  createMachine,
  createScope,
} from "../machine/index.js";
import { readProviderHost } from "../provider/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { listOfferedOperators } from "../source/index.js";
import createFilterEdits from "./createFilterEdits.js";
import listFilters from "./listFilters.js";
import presentQuickFilter from "./presentQuickFilter.js";
import type {
  FilterControl,
  FilterFacet,
  PresentedQuickFilter,
  QuickFilters,
  QuickFiltersConfig,
} from "./types.js";

/** A control that has or takes focus, and its place among its field's. */
type HeldControl = {
  readonly id: string;
  readonly field: string;
  readonly place: number;
};

/** Whether Up and Down stop on a control. */
const isInList = ({ act }: FilterControl): boolean =>
  act.kind === "search" || (act.kind === "command" && act.isListed);

/**
 * Create the quick filters of one bar: each field's values as words or a
 * panel, as data, and the commands that edit them. It reads the query from
 * the store each time and holds only what is typed and not yet applied.
 *
 * @note Impure: holds what is typed, and subscribes to the store while
 * observed.
 *
 * @param context - The provider, and the root's words and announcer.
 * @param config - The fields to filter by, in order.
 * @returns The quick filters.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createQuickFilters<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  config: QuickFiltersConfig,
): QuickFilters {
  const { provider } = context;
  const scope = createScope(context);
  const { group, schema, capabilities, outcome } = scope;
  const result = provider.store.result.state;
  const hasHref = readProviderHost(provider).navigation.spellHref !== undefined;
  let listed = listFilters(config.fields, schema, capabilities);
  const edits = createFilterEdits(scope);
  const searches = new Map<string, string>();
  /** The fields whose options were seen on their way. */
  const awaited = new Set<string>();
  let held: HeldControl | null = null;
  /** The control that is to take focus, until the binding moved it. */
  let wanted: HeldControl | null = null;

  const readFacet = (definition: SchemaFieldDefinition): FilterFacet => {
    const { status, facets } = result.get().outcome;
    const { latest, answered } = scope.readFacets();
    const isPending = status === "pending" || status === "refreshing";
    return {
      latest: latest?.[definition.field] ?? null,
      answered: answered?.[definition.field] ?? null,
      // The schema's options are known, and a facet nobody answers never comes.
      isAwaited:
        definition.kind === "choices" &&
        definition.options === undefined &&
        facets === null &&
        isPending,
    };
  };

  /** Each filter as it shows, with what its controls do. */
  const present = (): readonly PresentedQuickFilter[] => {
    const { messages, names } = scope.readWords();
    return listed.map(({ definition, arrangement }) => {
      const { field } = definition;
      return presentQuickFilter(
        {
          definition,
          label: names.readFieldLabel(field),
          conjuncts: listFieldConjuncts(group.state.get(), field),
          offered: listOfferedOperators(definition, capabilities),
          group,
          messages,
          names,
          hasHref,
          isScripted: machine.wasObserved(),
          facet: readFacet(definition),
          wasAwaited: awaited.has(field),
          search: searches.get(field) ?? "",
          readTyped: edits.readTyped,
        },
        arrangement,
      );
    });
  };

  const listControls = (): readonly FilterControl[] =>
    present().flatMap(({ controls }) => controls);
  const listOwn = (field: string): readonly FilterControl[] =>
    listControls().filter((control) => control.field === field);
  const findControl = (id: string): FilterControl | undefined =>
    listControls().find((control) => control.id === id);

  const isListed = (field: string): boolean =>
    listed.some(({ definition }) => definition.field === field);
  const isPanel = (id: string): boolean =>
    listed.some(({ definition }) => id === `${definition.field}:panel`);

  /**
   * Where a control stands now, or what takes its place once it went: the
   * next one, the one before or its panel. Null once its filter is gone.
   */
  const moveOn = (control: HeldControl): HeldControl | null => {
    const { id, field, place } = control;
    const own = listOwn(field);
    const at = own.findIndex((one) => one.id === id);
    if (at >= 0) return { id, field, place: at };
    if (!isListed(field)) return null;
    const next = own.at(place) ?? own.at(place - 1);
    return { id: next?.id ?? `${field}:panel`, field, place };
  };

  /** Take in a change: options on their way, and controls that moved or went. */
  const follow = (): void => {
    for (const { definition } of listed) {
      if (readFacet(definition).isAwaited) awaited.add(definition.field);
    }
    if (wanted !== null) wanted = moveOn(wanted);
    if (held === null) return;
    const now = moveOn(held);
    if (now?.id === held.id) {
      held = now;
      return;
    }
    held = null;
    wanted ??= now;
  };

  const machine = createMachine({
    read: () => ({
      filters: present().map(({ filter }) => filter),
      focus:
        wanted === null ? null : { kind: "control" as const, id: wanted.id },
    }),
    follow: () => {
      const stops = [
        group.state.subscribe(() => {
          follow();
          machine.publish();
        }),
        result.subscribe(() => {
          outcome.settle();
          follow();
          machine.publish();
        }),
      ];
      return () => {
        for (const stop of stops) stop();
      };
    },
    catchUp: () => {
      // Nobody has focus in a control that was not there.
      held = null;
      wanted = null;
      follow();
      // Words of a command nobody observed are not said later.
      outcome.drop();
    },
    rest: outcome.drop,
  });
  const { command } = machine;
  /** A command that can take a control away. */
  const editCommand = <TArgs extends readonly unknown[], TResult>(
    run: (...args: TArgs) => TResult,
  ) =>
    command((...args: TArgs): TResult => {
      const result = run(...args);
      follow();
      return result;
    });

  const locate = ({ id, field }: FilterControl): HeldControl => ({
    id,
    field,
    place: listOwn(field).findIndex((control) => control.id === id),
  });
  /**
   * Focus went from the control that had it, to another or to none: what is
   * typed there applies, which may take the other one away.
   */
  const moveHeld = (next: FilterControl | null): void => {
    const left = held === null ? undefined : findControl(held.id);
    held = next === null ? null : locate(next);
    if (left !== undefined && left.id !== next?.id) edits.commitTyped(left);
  };

  /** Up and Down through a list's options and its search, to either end. */
  const pressInList = (control: FilterControl, key: string): boolean => {
    if (key !== "ArrowDown" && key !== "ArrowUp") return false;
    if (!isInList(control)) return false;
    const list = listOwn(control.field).filter(isInList);
    const at =
      list.findIndex(({ id }) => id === control.id) +
      (key === "ArrowDown" ? 1 : -1);
    const next = at < 0 ? undefined : list.at(at);
    if (next !== undefined) wanted = locate(next);
    return true;
  };
  const pressInInput = (control: FilterControl, key: string): boolean => {
    if (key === "Escape") edits.dropTyped(control.id);
    if (key !== "Enter") return false;
    edits.commitTyped(control);
    return true;
  };

  return {
    state: machine.state,
    observe: machine.observe,
    update: editCommand((next) => {
      scope.update(next);
      if (next.fields === undefined) return;
      const before = listControls();
      listed = listFilters(next.fields, schema, capabilities);
      // What was typed in a filter goes with it.
      for (const { id, field } of before) {
        if (isListed(field)) continue;
        edits.dropTyped(id);
        searches.delete(field);
      }
    }),
    choose: editCommand((controlId) => {
      const control = findControl(controlId);
      if (control?.act.kind !== "command") return;
      const { command: edit } = control.act;
      if (edit !== null) edits.run(control.field, edit);
    }),
    type: editCommand((controlId, text, readable = true) => {
      const control = assertInvariant(
        findControl(controlId),
        `no control "${controlId}" stands`,
      );
      if (control.act.kind === "search") {
        searches.set(control.field, text);
        return;
      }
      edits.type(controlId, text, readable);
      // Typing there, focus is there.
      held = locate(control);
    }),
    press: editCommand((controlId, { key, composing }: KeyPress) => {
      const control = findControl(controlId);
      if (composing || control === undefined) return false;
      return control.act.kind === "input"
        ? pressInInput(control, key)
        : pressInList(control, key);
    }),
    arrive: editCommand((controlId) => {
      const control = findControl(controlId);
      // On a panel itself focus is on no control; any other id came too late.
      if (control !== undefined) moveHeld(control);
      else if (isPanel(controlId)) moveHeld(null);
    }),
    leave: editCommand(() => moveHeld(null)),
    focused: command(() => {
      wanted = null;
    }),
  };
}
