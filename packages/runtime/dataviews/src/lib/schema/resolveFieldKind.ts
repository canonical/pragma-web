import type { Predicate, PredicateOperand } from "../query/index.js";
import compareByCodeUnit from "./compareByCodeUnit.js";
import isCalendarDate from "./isCalendarDate.js";
import parseNumberWithUnit from "./parseNumberWithUnit.js";
import readInstant from "./readInstant.js";
import type {
  ChoicesField,
  DateField,
  FieldKind,
  FieldKindRules,
  KindOrder,
  NumberField,
  NumberUnits,
  OrderKey,
  PresenceField,
  SchemaFieldDefinition,
  TextField,
} from "./types.js";

const createKey = (rank: number, text = ""): OrderKey => ({ rank, text });

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const describeOperand = (value: PredicateOperand): string =>
  typeof value === "string" ? `"${value}"` : String(value);

/** The single bound a range predicate carries. */
const readBound = (predicate: Predicate): unknown => predicate.operands.at(0);

/** Two values of one kind compared by identity, as every scalar kind is. */
const isSameValue = (a: unknown, b: unknown): boolean => a === b;

/**
 * Order two numbers, or two strings by code point. Values of different
 * types, and `NaN`, are incomparable — the source never invents an order
 * across types, and never reports a `NaN` as within a range.
 */
const compareScalars = (
  value: unknown,
  bound: PredicateOperand,
): number | null => {
  if (typeof value === "number" && typeof bound === "number") {
    return Number.isNaN(value) || Number.isNaN(bound)
      ? null
      : Math.sign(value - bound);
  }
  if (typeof value === "string" && typeof bound === "string") {
    return compareByCodeUnit(value, bound);
  }
  return null;
};

const CHOICES: FieldKindRules<ChoicesField> = {
  operators: ["isAny", "isNone"],
  rejectDefinition: (definition) => {
    // Left out, the options are the server's: there is no list to check, and
    // any text may be labelled.
    if (definition.options === undefined) {
      return null;
    }
    if (definition.options.length === 0) {
      return `choices field "${definition.field}" requires at least one option`;
    }
    if (
      definition.options.some(
        (option) => typeof option === "number" && !Number.isFinite(option),
      )
    ) {
      return `choices field "${definition.field}" requires finite number options`;
    }
    const spelled = new Set(definition.options.map((option) => String(option)));
    if (spelled.size !== definition.options.length) {
      return `choices field "${definition.field}" has options with colliding string forms`;
    }
    const unknown = Object.keys(definition.optionLabels ?? {}).find(
      (value) => !spelled.has(value),
    );
    return unknown === undefined
      ? null
      : `choices field "${definition.field}" labels "${unknown}", which is not one of its options`;
  },
  input: {
    kind: "text",
    parse: (definition, input) => {
      if (definition.options === undefined) {
        // The server's options: the text is the option, as its facet lists it.
        return { status: "valid", operand: input };
      }
      const operand = definition.options.find(
        (option) => String(option) === input,
      );
      return operand === undefined
        ? {
            status: "invalid",
            reason: `"${input}" is not an option of "${definition.field}"`,
          }
        : { status: "valid", operand };
    },
  },
  rejectOperands: (definition, operands) => {
    const { options } = definition;
    for (const operand of operands) {
      // The server's options are text, as the wire spells them; a closed
      // list takes only its own.
      const isOption =
        options === undefined
          ? typeof operand === "string"
          : options.some((option) => option === operand);
      if (!isOption) {
        return `${describeOperand(operand)} is not an option of "${definition.field}"`;
      }
    }
    return null;
  },
  readApplied: (predicate) => new Set(predicate.operands),
  areAppliedEqual: (a, b) => {
    if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) {
      return false;
    }
    for (const entry of a) {
      if (!b.has(entry)) {
        return false;
      }
    }
    return true;
  },
  compareToBound: compareScalars,
  createOrder: (definition) => {
    // Keyed by string form, as the schema matches an option to an input:
    // colliding string forms are rejected at construction, so this is exact.
    // The server's options have no declared order: every value orders by
    // its text alone.
    const ranks = new Map(
      (definition.options ?? []).map((option, index) => [
        String(option),
        index,
      ]),
    );
    return {
      readKey: (value) => {
        if (typeof value !== "string" && typeof value !== "number") {
          return null;
        }
        const text = String(value);
        const rank = ranks.get(text);
        // A value the options do not list is still a value: it orders after
        // every declared one rather than disappearing into the empties.
        return rank === undefined
          ? createKey(ranks.size, text)
          : createKey(rank);
      },
      compareText: compareByCodeUnit,
    };
  },
};

/**
 * Why a number field's units are malformed, or null when they are not: the
 * base unit must be a display unit of factor 1, each factor finite and
 * positive and greater than the one before, and each symbol non-empty,
 * without spaces and distinct from the others, case aside, as it is typed.
 */
const rejectUnits = (field: string, units: NumberUnits): string | null => {
  const symbols = units.display.map(({ symbol }) => symbol.toLowerCase());
  if (
    !units.display.some(
      ({ symbol, factor }) => symbol === units.base && factor === 1,
    )
  ) {
    return `number field "${field}" does not display its base unit "${units.base}" with a factor of 1`;
  }
  // A symbol is read after the digits, so it cannot start as a number does.
  if (symbols.some((symbol) => !/^[^\s\d.+-]\S*$/.test(symbol))) {
    return `number field "${field}" has a unit symbol that is empty, holds a space or starts as a number does`;
  }
  if (new Set(symbols).size !== symbols.length) {
    return `number field "${field}" has two unit symbols that are the same, case aside`;
  }
  // Each factor above the one before, the first above zero.
  let previous = 0;
  for (const { factor } of units.display) {
    if (!Number.isFinite(factor) || factor <= previous) {
      return `number field "${field}" has unit factors that are not positive and ascending`;
    }
    previous = factor;
  }
  return null;
};

const NUMBER_ORDER: KindOrder = {
  readKey: (value) => (isFiniteNumber(value) ? createKey(value) : null),
  compareText: compareByCodeUnit,
};

const NUMBER: FieldKindRules<NumberField> = {
  operators: ["gte", "lte"],
  rejectDefinition: ({ field, min, max, units }) => {
    if (
      (min !== undefined && !Number.isFinite(min)) ||
      (max !== undefined && !Number.isFinite(max))
    ) {
      return `number field "${field}" requires finite bounds`;
    }
    if (min !== undefined && max !== undefined && min > max) {
      return `number field "${field}" has an inverted range`;
    }
    return units === undefined ? null : rejectUnits(field, units);
  },
  input: {
    kind: "text",
    parse: (definition, input, decimalSeparator) => {
      const read = parseNumberWithUnit(
        input,
        definition.units,
        decimalSeparator,
      );
      switch (read.kind) {
        case "value":
          return { status: "valid", operand: read.value };
        case "incomplete":
          return { status: "incomplete" };
        case "unknown-unit":
          return {
            status: "invalid",
            reason: `"${read.symbol}" is not a unit; use ${read.accepted.join(" or ")}`,
          };
        case "not-a-number":
          return { status: "invalid", reason: "not a number" };
      }
    },
  },
  rejectOperands: (definition, operands) => {
    for (const operand of operands) {
      if (!isFiniteNumber(operand)) {
        return `${describeOperand(operand)} is not a finite number`;
      }
      if (definition.min !== undefined && operand < definition.min) {
        return `${describeOperand(operand)} is below the minimum of ${definition.min}`;
      }
      if (definition.max !== undefined && operand > definition.max) {
        return `${describeOperand(operand)} is above the maximum of ${definition.max}`;
      }
    }
    return null;
  },
  readApplied: readBound,
  areAppliedEqual: isSameValue,
  compareToBound: compareScalars,
  createOrder: () => NUMBER_ORDER,
};

/**
 * A presence field orders in two ranks: unset, then set. Its domain is
 * presence — the one thing it filters on — so anything but an absent or
 * null value is set, `false` included, and ordering and `isSet` agree about
 * which rows are set and which are not. `false` and `true` share the set rank, so the next
 * term or the tiebreak orders them. No value is empty to this kind; a row
 * the field does not apply to is placed by the ordering, not by the kind.
 */
const PRESENCE_ORDER: KindOrder = {
  readKey: (value) => createKey(value === null || value === undefined ? 0 : 1),
  compareText: compareByCodeUnit,
};

const PRESENCE: FieldKindRules<PresenceField> = {
  operators: ["isSet"],
  // A presence field is its name and nothing more.
  rejectDefinition: () => null,
  input: {
    kind: "none",
    reason: "presence fields edit through direct commands",
  },
  // `true` asks for a value, `false` for none; operand arity is the
  // operator's concern, and the grammar checks it.
  rejectOperands: (_definition, operands) => {
    for (const operand of operands) {
      if (typeof operand !== "boolean") {
        return `${describeOperand(operand)} is neither true nor false`;
      }
    }
    return null;
  },
  // A presence predicate without its operand asks for a value, as a link
  // spelled before presence took a boolean does.
  readApplied: (predicate) => predicate.operands.at(0) !== false,
  areAppliedEqual: isSameValue,
  // Presence has no range: it orders in two ranks, and a set `false` and a
  // set `true` tie, so no bound compares with either.
  compareToBound: () => null,
  createOrder: () => PRESENCE_ORDER,
};

const DATE_ORDER: KindOrder = {
  readKey: (value) => {
    const at = readInstant(value);
    return at === null ? null : createKey(at);
  },
  compareText: compareByCodeUnit,
};

const DATE: FieldKindRules<DateField> = {
  operators: ["gte", "lte"],
  rejectDefinition: () => null,
  input: {
    kind: "text",
    parse: (_definition, input) => ({ status: "valid", operand: input }),
  },
  rejectOperands: (_definition, operands) => {
    for (const operand of operands) {
      if (typeof operand !== "string" || !isCalendarDate(operand)) {
        return `${describeOperand(operand)} is not an ISO-8601 calendar date (YYYY-MM-DD)`;
      }
    }
    return null;
  },
  readApplied: readBound,
  areAppliedEqual: isSameValue,
  // The filter domain is the calendar date, so a row's value is compared
  // with the bound as the calendar-date string it was given as.
  compareToBound: compareScalars,
  createOrder: () => DATE_ORDER,
};

const TEXT: FieldKindRules<TextField> = {
  operators: [
    "is",
    "isNot",
    "contains",
    "notContains",
    "startsWith",
    "endsWith",
  ],
  rejectDefinition: () => null,
  input: {
    kind: "text",
    // Literal: the operand is the text looked for, spaces and all.
    parse: (_definition, input) => ({ status: "valid", operand: input }),
  },
  rejectOperands: (_definition, operands) => {
    for (const operand of operands) {
      // An empty operand is held by every string, so it restricts nothing.
      if (typeof operand !== "string" || operand === "") {
        return `${describeOperand(operand)} is not non-empty text`;
      }
    }
    return null;
  },
  readApplied: readBound,
  areAppliedEqual: isSameValue,
  compareToBound: compareScalars,
  /**
   * Text orders by the comparison the source's collation resolves to. An
   * empty string carries nothing to order by, so it is empty rather than a
   * value: two blank cells a reader cannot tell apart must not order
   * differently, and one of them must not move with the direction while the
   * other stays last.
   */
  createOrder: (_definition, compareText) => ({
    readKey: (value) =>
      typeof value === "string" && value !== "" ? createKey(0, value) : null,
    compareText,
  }),
};

/**
 * The one table of field kinds. Each row is typed against its own
 * definition, and the table against every kind, so adding a kind is a
 * compile error until its row exists.
 */
const FIELD_KINDS: {
  readonly [TKind in FieldKind]: FieldKindRules<
    Extract<SchemaFieldDefinition, { readonly kind: TKind }>
  >;
} = {
  choices: CHOICES,
  number: NUMBER,
  presence: PRESENCE,
  date: DATE,
  text: TEXT,
};

/**
 * Resolve everything one field kind decides. The rules are typed against
 * the widest definition, because every caller holds a definition it has
 * already narrowed by the same kind; the table's own rows are typed
 * against theirs.
 */
export default function resolveFieldKind(kind: FieldKind): FieldKindRules {
  return FIELD_KINDS[kind] as FieldKindRules;
}
