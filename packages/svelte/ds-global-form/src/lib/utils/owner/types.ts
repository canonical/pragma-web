/** A form's values, by field name. */
export type FormValues = Record<string, unknown>;

/** The values a path stops at rather than reading into. */
type PathLeaf =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | Date
  | Blob
  | FileList;

/** Tells whether two types are the same type. */
type IsEqual<A, B> =
  (<G>() => G extends A ? 1 : 2) extends <G>() => G extends B ? 1 : 2
    ? true
    : false;

/** Tells whether any member of the union `Seen` is `Value`. */
type IsSeen<Seen, Value> = Seen extends unknown
  ? IsEqual<Seen, Value> extends true
    ? true
    : never
  : never;

/** The paths to `Key` and below it, whose value is `Value`. */
type PathFrom<Key extends string, Value, Seen> = unknown extends Value
  ? Key | `${Key}.${string}`
  : Value extends PathLeaf
    ? Key
    : true extends IsSeen<Seen, Value>
      ? Key
      : Key | `${Key}.${PathIn<Value, Seen | Value>}`;

/** The paths inside `Values`, stopping at a type already walked through. */
type PathIn<Values, Seen> = Values extends readonly (infer Item)[]
  ? PathFrom<`${number}`, Item, Seen>
  : {
      [Key in keyof Values & string]-?: PathFrom<Key, Values[Key], Seen>;
    }[keyof Values & string];

/**
 * A field name that reaches into nested values, as react-hook-form's `Path`:
 * object keys and array indices joined with `.`, as `address.city` or
 * `contacts.0.email`. The fields also accept SvelteKit's `contacts[0].email`
 * at runtime; the types follow the dotted form. A name that is not a path of
 * `Values` does not type-check.
 */
export type Path<Values> = Values extends unknown
  ? PathIn<Values, Values>
  : never;

/** The value of one segment of a path in `Values`. */
type SegmentValue<
  Values,
  Segment extends string,
> = Values extends readonly (infer Item)[]
  ? Segment extends `${number}`
    ? Item | undefined
    : undefined
  : Segment extends keyof Values
    ? Values[Segment]
    : undefined;

/**
 * The value at a path in `Values`, as react-hook-form's `PathValue`:
 * `PathValue<{ address: { city: string } }, "address.city">` is `string`, so
 * a value of another type does not type-check there.
 */
export type PathValue<Values, P extends string> = unknown extends Values
  ? unknown
  : // Any path of a record of unknown values, such as `FormValues`, is unknown.
    string extends keyof Values
    ? unknown extends Values[keyof Values]
      ? unknown
      : PathValueIn<Values, P>
    : PathValueIn<Values, P>;

/** The value at a path in `Values`, segment by segment. */
type PathValueIn<
  Values,
  P extends string,
> = P extends `${infer Segment}.${infer Rest}`
  ? PathValue<SegmentValue<Values, Segment>, Rest>
  : SegmentValue<Values, P>;

/**
 * The state a `Form` reads and writes by field name: values, and optionally
 * errors, blur and submission. Every read must be reactive under runes, as
 * reads of a `$state` object are; adapt a store that is not with
 * `createBinding`.
 */
export type FormOwner<Values extends FormValues = FormValues> = {
  /** The current values, by field name, nested as the names say. */
  readonly values: Values;
  /**
   * Returns the value at a field's path. Leave it unset and the fields read
   * the path in `values` themselves.
   */
  getValue?<Name extends Path<Values>>(
    name: Name,
  ): PathValue<Values, Name> | undefined;
  /** Writes the value at a field's path. Writing `undefined` drops it. */
  setValue<Name extends Path<Values>>(
    name: Name,
    value: PathValue<Values, Name> | undefined,
  ): void;
  /**
   * Returns the field's validation message, if any. A field shows every
   * message it is given: when errors exist is the owner's business.
   */
  getError?(name: Path<Values>): string | undefined;
  /** Called when the user leaves the field. */
  blur?(name: Path<Values>): void;
  /**
   * Called when the form is submitted, after native validation passed. Call
   * `event.preventDefault()` to stop the browser posting the form.
   */
  submit?(event: SubmitEvent): void;
  /**
   * Called by a field array before it writes the array at `name`, to move the
   * state kept under it, such as errors and touched fields, with its items:
   * `toIndex` returns an item's new index, or `undefined` for an item that is
   * gone.
   */
  reindex?(
    name: Path<Values>,
    toIndex: (index: number) => number | undefined,
  ): void;
};

/** The owner state of one field, to spread onto a `Field` or field component. */
export type FieldBinding = {
  readonly error: string | undefined;
  onblur: () => void;
};

/**
 * A store that is not reactive under runes, such as a form library's own
 * store: the owner methods plus a way to read every value and to subscribe to
 * changes.
 */
export type BindingSource<Values extends FormValues = FormValues> = Omit<
  FormOwner<Values>,
  "values"
> & {
  /** Returns the current values. */
  getValues(): Values;
  /** Calls `notify` after every change, and returns a function that stops it. */
  subscribe(notify: () => void): () => void;
};

/** A form's validation messages, by field path joined with `.`. */
export type FormErrors<Values extends FormValues = FormValues> = Partial<
  Record<Path<Values>, string>
>;

/**
 * When `createFormState` validates, as react-hook-form's `mode`. Every mode
 * also validates on submit, and after the first submit on every change.
 * - `onSubmit`: on submit only.
 * - `onChange`: on every change.
 * - `onBlur`: when the user leaves a field.
 * - `onTouched`: when the user first leaves a field, then on its every change.
 */
export type ValidationMode = "onSubmit" | "onChange" | "onBlur" | "onTouched";

/** Options of `createFormState`. */
export type FormStateOptions<Values extends FormValues = FormValues> = {
  /** The initial values, restored by `reset`. */
  defaultValues?: Values;
  /**
   * Messages to show from the start, such as a SvelteKit action's
   * `form.errors`. Validation replaces them, and `reset` clears them.
   */
  errors?: FormErrors<Values>;
  /**
   * Returns the messages of the invalid fields, or a promise of them, as
   * react-hook-form's asynchronous resolvers do. Leave a valid field out.
   */
  validate?: (
    values: Readonly<Values>,
  ) => FormErrors<Values> | Promise<FormErrors<Values>>;
  /** When to validate. Default: "onSubmit". */
  mode?: ValidationMode;
  /**
   * Called with the values on a valid submit, instead of posting the form.
   * Leave it unset to let a valid form post natively, for example to a
   * SvelteKit action.
   */
  onSubmit?: (values: Values) => void | Promise<void>;
};

/** The owner `createFormState` returns. */
export type FormState<Values extends FormValues = FormValues> =
  ResettableOwner<Values> & {
    /** The current messages, by field path joined with `.`. */
    readonly errors: Readonly<FormErrors<Values>>;
    /** The fields the user has left, by field path joined with `.`. */
    readonly touched: Readonly<Partial<Record<Path<Values>, true>>>;
    /** Has the form been submitted since it was created or reset. */
    readonly isSubmitted: boolean;
    /** Is an asynchronous `onSubmit` running. */
    readonly isSubmitting: boolean;
    /** Is an asynchronous validation running. */
    readonly isValidating: boolean;
    getValue<Name extends Path<Values>>(
      name: Name,
    ): PathValue<Values, Name> | undefined;
    getError(name: Path<Values>): string | undefined;
    blur(name: Path<Values>): void;
    submit(event: SubmitEvent): void;
    reindex(
      name: Path<Values>,
      toIndex: (index: number) => number | undefined,
    ): void;
  };

/** A field's asynchronous check: resolves to its message, or `undefined` when valid. */
export type FieldValidator<Value> = (
  value: Value,
  signal: AbortSignal,
) => Promise<string | undefined>;

/** An owner that can return to its initial values. */
export type ResettableOwner<Values extends FormValues = FormValues> =
  FormOwner<Values> & {
    /** Returns every value to its initial state. */
    reset(): void;
  };

/** An owner whose fields are also checked asynchronously. */
export type ValidatedOwner<Values extends FormValues = FormValues> =
  ResettableOwner<Values> & {
    /**
     * Checks every validated field against its current value and resolves to
     * whether the form is free of errors.
     */
    validate(): Promise<boolean>;
  };

/** How a piece of latest-only work ended. */
export type LatestOutcome<Output> =
  | { status: "done"; value: Output }
  | { status: "failed"; error: unknown }
  | { status: "superseded" };

/**
 * A schema that follows Standard Schema v1, the interface Zod (3.24 and
 * later), Valibot and ArkType schemas implement under their `~standard`
 * property. The interface is copied here, as the specification intends, so the
 * package needs no dependency to accept such a schema.
 */
export type StandardSchema<Input = unknown, Output = Input> = {
  readonly "~standard": {
    /** The version of the specification. */
    readonly version: 1;
    /** The library that made the schema. */
    readonly vendor: string;
    /** Validates an unknown value, synchronously or not. */
    readonly validate: (
      value: unknown,
    ) => StandardSchemaResult<Output> | Promise<StandardSchemaResult<Output>>;
    /** The input and output types, for inference only. */
    readonly types?:
      | { readonly input: Input; readonly output: Output }
      | undefined;
  };
};

/** The result of a Standard Schema validation: a value, or issues. */
export type StandardSchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: readonly StandardSchemaIssue[] };

/** One problem a Standard Schema found. */
export type StandardSchemaIssue = {
  /** The message to show. */
  readonly message: string;
  /** Where the problem is in the value: keys, or segments holding a key. */
  readonly path?:
    | readonly (PropertyKey | { readonly key: PropertyKey })[]
    | undefined;
};

/** The type of one item of the array at `Name` in `Values`. */
export type FieldArrayItem<
  Values extends FormValues,
  Name extends Path<Values>,
> =
  NonNullable<PathValue<Values, Name>> extends readonly (infer Item)[]
    ? Item
    : unknown;

/** A list of repeated fields bound to an owner's array, by `bindFieldArray`. */
export type FieldArray<Item> = {
  /**
   * The current items, each with a key that stays with it across `move` and
   * `remove`: key an `{#each}` by it.
   */
  readonly items: readonly { readonly key: string; readonly value: Item }[];
  /** Adds an item at the end, without errors or touched fields. */
  append(value: Item): void;
  /** Removes the item at `index`, with its errors and touched fields. */
  remove(index: number): void;
  /**
   * Moves the item at `from` to `to`, shifting the items between, with their
   * errors and touched fields.
   */
  move(from: number, to: number): void;
  /**
   * Replaces every item, with new keys. The errors and touched fields at the
   * indices within the new length stay; those beyond it are dropped.
   */
  replace(values: readonly Item[]): void;
};

/**
 * The part of a TanStack Form instance (`createForm` or `FormApi`, version 1)
 * that `bindTanStackForm` uses. It is written out here, so the package needs no
 * dependency on TanStack Form to accept one; the names are TanStack's own.
 */
export type TanStackFormApi<Values extends FormValues = FormValues> = {
  /** The form's state, whose `values` hold every value. */
  readonly state: { readonly values: Values };
  /** The store holding the state, which tells its listeners of each change. */
  readonly store: {
    subscribe(listener: () => void): { unsubscribe(): void };
  };
  /** Reads the value at a field's path. */
  getFieldValue(field: never): unknown;
  /** Writes the value at a field's path. */
  setFieldValue(field: never, updater: never): void;
  /** Reads a field's meta, which holds its errors. */
  getFieldMeta(field: never): unknown;
  /** Updates a field's meta. */
  setFieldMeta(field: never, updater: never): void;
  /** Runs a field's validators for one cause. */
  validateField(field: never, cause: "blur"): unknown;
  /** Validates the form and calls its `onSubmit` when it is valid. */
  handleSubmit(): Promise<void>;
  /** Returns every value to its default. */
  reset(): void;
};
