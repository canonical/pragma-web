import { assertInvariant } from "../assertion/index.js";
import { listFacetOptions } from "../clauses/index.js";
import type { FilterHandle, TextFilterOperator } from "../filter/index.js";
import {
  type BindingContext,
  createMachine,
  createScope,
  type FocusTarget,
} from "../machine/index.js";
import {
  hasDestinations,
  readProviderHost,
  watchDestinations,
} from "../provider/index.js";
import type { PredicateOperator, Slice } from "../query/index.js";
import type { Facet } from "../result/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { listOfferedOperators } from "../source/index.js";
import { isNarrowingIssue, listHiddenFields } from "../wire/index.js";
import { GROUP_ID } from "./constants.js";
import presentField from "./presentField.js";
import presentRefusals from "./presentRefusals.js";
import type {
  Filters,
  FiltersAct,
  FiltersConfig,
  FiltersState,
  PresentedControls,
} from "./types.js";

/** What a facet's counts depend on, spelled to compare by value. */
const spellRestriction = ({ filter, search }: Slice): string =>
  JSON.stringify([filter, search]);

/**
 * Create the filters form of one root: its controls as data, where each
 * stands, and the commands that edit the query. It holds only what the query
 * cannot say: which controls "More filters" keeps, the server's options seen
 * so far, and how a text is to match.
 *
 * It reads the records of `createFilterInputs`, and does not observe them: the
 * root does, beside this machine. Where nobody does, the form stands still as
 * the query changes, and nothing says so.
 *
 * @note Impure: holds the above, and subscribes to the records, the store and
 * the address while observed.
 *
 * @param context - The provider, and the root's words and announcer.
 * @param config - The root's records, observed by the root, and the fields that always show.
 * @returns The filters form.
 * @throws When `primary` names a field the schema lacks.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createFilters<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  { inputs, primary }: FiltersConfig,
): Filters {
  const { provider } = context;
  const scope = createScope(context);
  const { group, schema, capabilities } = scope;
  const result = provider.store.result.state;
  const { navigation, clearRefused, spellRefusedHref } =
    readProviderHost(provider);
  const hasHref = hasDestinations(provider);
  const readPrimary = (
    fields: readonly string[] = [],
  ): readonly SchemaFieldDefinition[] =>
    fields.map((field) => {
      const definition = schema.findField(field);
      if (definition === undefined) {
        throw new Error(`the schema has no field "${field}" to mark primary`);
      }
      return definition;
    });
  let marked = readPrimary(primary);
  /** The fields that showed as "More filters" opened; null while closed. */
  let pinned: ReadonlySet<string> | null = null;
  /** The control that has focus. */
  let held: string | null = null;
  let focus: FocusTarget | null = null;
  /** How each field's text was last chosen to match. */
  const matches = new Map<string, TextFilterOperator>();
  const serverOptions = new Map<string, ReadonlySet<string>>();

  /** A field's records, by operator. */
  const readHandles = (
    field: string,
  ): Readonly<Partial<Record<PredicateOperator, FilterHandle<unknown>>>> =>
    assertInvariant(
      inputs.handles[field],
      `the root holds no filters for ${field}`,
    );
  /** How many conjuncts restrict a field, as its records hold them. */
  const countConjuncts = (field: string): number =>
    Object.values(readHandles(field)).reduce(
      (count, { applied, others }) =>
        count + Number(applied.get().kind === "value") + others.get().length,
      0,
    );
  const isMarked = (field: string): boolean =>
    marked.some((definition) => definition.field === field);
  /** Whether focus is in a field's presence control. */
  const isHeld = (field: string): boolean =>
    held?.startsWith(`${field}:isSet:`) === true;
  const isShown = (field: string): boolean =>
    isMarked(field) || countConjuncts(field) > 0 || isHeld(field);

  /** The facets that answer the filters and search that apply. */
  const readAnswered = (): Readonly<Record<string, Facet>> | null => {
    const { facets, provenance } = result.get().outcome;
    const { slice } = group.state.get();
    return provenance !== null &&
      spellRestriction(provenance.slice) === spellRestriction(slice)
      ? facets
      : null;
  };
  const listServerOptions = (field: string): readonly string[] => [
    ...(serverOptions.get(field) ?? []),
  ];
  /** Add the options the latest result lists: one it drops stays. */
  const seeOptions = (): void => {
    const { facets } = result.get().outcome;
    for (const [field, facet] of Object.entries(facets ?? {})) {
      serverOptions.set(
        field,
        new Set([...listServerOptions(field), ...listFacetOptions(facet)]),
      );
    }
  };

  /** Whether a field under "More filters" has a control to show there. */
  const hasControl = (definition: SchemaFieldDefinition): boolean => {
    const { field } = definition;
    // What restricts always shows, whatever the source declares.
    if (countConjuncts(field) > 0) return true;
    return (
      Object.hasOwn(capabilities.filter, field) &&
      (definition.kind !== "choices" ||
        definition.options !== undefined ||
        listServerOptions(field).length > 0)
    );
  };

  /** Some fields' controls. */
  const presentFields = (
    fields: readonly SchemaFieldDefinition[],
  ): PresentedControls => {
    const { messages, names } = scope.readWords();
    const answered = readAnswered();
    const presented = fields.map((definition) => {
      const { field } = definition;
      const handles = readHandles(field);
      return presentField({
        definition,
        label: names.readFieldLabel(field),
        offered: listOfferedOperators(definition, capabilities),
        // The records are keyed by the schema's own fields and operators, and
        // each presenter names what its kind applies.
        findHandle: <TApplied>(operator: PredicateOperator) =>
          assertInvariant(
            handles[operator],
            `the root holds no filter for ${field} ${operator}`,
          ) as FilterHandle<TApplied>,
        group,
        messages,
        names,
        hasHref,
        isScripted: machine.wasObserved(),
        facet: answered?.[field] ?? null,
        serverOptions: listServerOptions(field),
        isShownByOne:
          marked.length > 0 &&
          pinned === null &&
          !isMarked(field) &&
          countConjuncts(field) === 1,
        isHeld: isHeld(field),
        match: matches.get(field) ?? null,
      });
    });
    return {
      controls: presented.flatMap(({ controls }) => controls),
      acts: presented.flatMap(({ acts }) => acts),
    };
  };

  /** The whole form, with what each control does. */
  const present = (): {
    readonly state: FiltersState;
    readonly acts: readonly FiltersAct[];
  } => {
    seeOptions();
    const hasMarks = marked.length > 0;
    const others = schema.fields.filter(({ field }) => !isMarked(field));
    const isOutside = ({ field }: SchemaFieldDefinition): boolean =>
      pinned?.has(field) ?? isShown(field);
    const outside = presentFields(
      hasMarks ? [...marked, ...others.filter(isOutside)] : schema.fields,
    );
    const fieldsInside = hasMarks
      ? others.filter(
          (definition) => !isOutside(definition) && hasControl(definition),
        )
      : [];
    const inside = presentFields(fieldsInside);
    const { slice, window, refused } = group.state.get();
    const { refusals, acts } = presentRefusals({
      ...scope.readWords(),
      issues: refused,
      params: navigation.read(),
      spellClearHref: machine.wasObserved() ? () => null : spellRefusedHref,
    });
    return {
      state: {
        groupId: GROUP_ID,
        controls: outside.controls,
        // Kept while open, though nothing is left inside.
        more:
          hasMarks && (fieldsInside.length > 0 || pinned !== null)
            ? { open: pinned !== null, controls: inside.controls }
            : null,
        refusals,
        // The controls submit every filter, so the rest is the query without
        // any, from the first page; submitting drops what was refused.
        hidden: hasHref
          ? listHiddenFields(
              group.spellHref({
                slice: { ...slice, filter: [] },
                window: { ...window, page: 1, cursor: null },
              }),
              refused
                .filter(isNarrowingIssue)
                .map(({ parameter }) => parameter),
            )
          : null,
        focus,
      },
      acts: [...outside.acts, ...inside.acts, ...acts],
    };
  };
  const findAct = (id: string): FiltersAct | undefined =>
    present().acts.find((act) => act.id === id);

  const machine = createMachine({
    read: () => present().state,
    follow: () => {
      const stops = [
        inputs.changes,
        group.state,
        result,
        watchDestinations(provider),
      ].map((source) => source.subscribe(machine.publish));
      return () => {
        for (const stop of stops) stop();
      };
    },
    catchUp: () => {
      // Nobody has focus in a control that was not there.
      held = null;
      focus = null;
    },
    rest: scope.outcome.drop,
  });
  const { command } = machine;
  const focusOn = (id: string | null): void => {
    focus = id === null ? null : { kind: "control", id };
  };

  return {
    state: machine.state,
    observe: machine.observe,
    update: command((next) => {
      scope.update(next);
      if (!("primary" in next)) return;
      const before = marked;
      marked = readPrimary(next.primary);
      // Other marks place every control anew.
      if (
        marked.length !== before.length ||
        marked.some((definition, at) => definition !== before.at(at))
      ) {
        pinned = null;
      }
    }),
    choose: command((controlId) => {
      const act = findAct(controlId);
      switch (act?.kind) {
        case "set": {
          const operands = act.readOperands();
          if (operands === null) act.handle.clear();
          else act.handle.set(operands);
          focusOn(act.focus);
          return;
        }
        case "edit":
          group.editPredicates(act.edit);
          focusOn(act.focus);
          return;
        case "forget":
          clearRefused(act.parameter);
          focusOn(act.focus);
          return;
      }
    }),
    type: command((controlId, text, readable = true) => {
      const act = findAct(controlId);
      if (readable && act?.kind === "type") act.handle.edit(text);
    }),
    match: command((matchId, operator) => {
      const act = findAct(matchId);
      if (act?.kind !== "match") return;
      const { field, standing } = act;
      matches.set(field, operator);
      if (standing === null) return;
      group.editPredicates({
        remove: [standing.ref],
        add: [{ field, operator, operands: standing.operands }],
      });
      // The text may stand in another place now, and focus follows it.
      for (const next of present().acts) {
        if (
          next.kind === "match" &&
          next.field === field &&
          next.standing?.ref.operator === operator
        ) {
          focusOn(next.id);
        }
      }
    }),
    setMoreOpen: command((open) => {
      pinned = open
        ? (pinned ??
          new Set(schema.fields.map(({ field }) => field).filter(isShown)))
        : null;
    }),
    submit: command(inputs.endSessions),
    arrive: command((controlId) => {
      if (held === controlId) return;
      held = controlId;
      inputs.endSessions();
    }),
    leave: command(() => {
      held = null;
      inputs.endSessions();
    }),
    focused: command(() => {
      focus = null;
    }),
  };
}
