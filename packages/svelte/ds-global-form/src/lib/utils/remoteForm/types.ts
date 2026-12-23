import type { FieldProps } from "../../pattern/index.js";
import type { FormValues } from "../owner/index.js";
import type {
  REMOTE_INPUT_TYPES,
  REMOTE_MULTIPLE_INPUT_TYPES,
} from "./constants.js";

/** A validation issue reported by a SvelteKit remote form. */
export type RemoteFormIssue = {
  /** The validation message to show. */
  readonly message: string;
  /** The field's path segments, as strings and array indices. */
  readonly path: readonly (string | number)[];
};

/** The `{ x, y }` coordinates SvelteKit 3 posts for an `image` input. */
type KitImageValue = { x: number; y: number };

/**
 * SvelteKit's mapping from `.as(type)` input type to the value type it decodes.
 * Structural copy compatible with both SvelteKit 2 (`@sveltejs/kit`) and
 * SvelteKit 3 (`$app/server`).
 */
type KitInputTypeMap = {
  text: string;
  email: string;
  password: string;
  url: string;
  tel: string;
  search: string;
  number: number;
  range: number;
  date: string;
  "datetime-local": string;
  time: string;
  month: string;
  week: string;
  color: string;
  checkbox: boolean | string[];
  radio: string;
  file: File;
  hidden: string | number | boolean;
  submit: string | number | boolean;
  button: string;
  reset: string;
  image: string | KitImageValue;
  select: string;
  "select multiple": string[];
  "file multiple": File[];
};

/** Every `inputType` a `Field` routes on. */
export type FieldInputType = FieldProps["inputType"];

/** Every input type a SvelteKit remote form field takes in `.as(type)`. */
export type KitInputType = keyof KitInputTypeMap;

/** Valid SvelteKit `.as(type)` input types for a remote field value type. */
export type RemoteFormFieldType<Value> = {
  [Key in keyof KitInputTypeMap]: Value extends KitInputTypeMap[Key]
    ? Key
    : never;
}[keyof KitInputTypeMap];

/**
 * A SvelteKit remote form field that holds a value, as `bindRemoteField`
 * uses it: `form.fields.age`, not a field holding nested fields.
 */
export type RemoteField = {
  /** Returns the value that will be posted. */
  value(): unknown;
  /** Writes the value that will be posted. */
  set(value: never): unknown;
  /** Returns the field's validation issues, if any. */
  issues(): RemoteFormIssue[] | undefined;
  /** Returns the props to spread on an input of a SvelteKit type. */
  as(...args: never[]): { name: string };
};

/**
 * The value type of a remote form field, read back from its `value()`: an
 * array's items and an `image` input's coordinates are not optional.
 */
export type RemoteValueOf<Field extends RemoteField> =
  NonNullable<ReturnType<Field["value"]>> extends readonly (infer Item)[]
    ? NonNullable<Item>[]
    : NonNullable<ReturnType<Field["value"]>> extends infer Value
      ? "x" extends keyof Value
        ? "y" extends keyof Value
          ? Exclude<keyof Value, "x" | "y"> extends never
            ? Value extends { x?: number; y?: number }
              ? KitImageValue
              : Value
            : Value
          : Value
        : Value
      : never;

/** The `inputType`s whose value can hold several values. */
type MultipleInputType = keyof typeof REMOTE_MULTIPLE_INPUT_TYPES;

/**
 * The SvelteKit type a `Field` `inputType` posts as, for a value type: the
 * multiple type of a kind with one when the value is an array.
 */
type KitTypeOf<Kind extends FieldInputType, Value> = [Value] extends [
  readonly unknown[],
]
  ? Kind extends MultipleInputType
    ? (typeof REMOTE_MULTIPLE_INPUT_TYPES)[Kind]
    : never
  : (typeof REMOTE_INPUT_TYPES)[Kind];

/** The value a field of `Kind` binds, from a remote value: a file is a list. */
type BoundValue<Kind extends FieldInputType, Value> = Kind extends "file"
  ? Value extends File
    ? File[]
    : Value
  : Value;

/** The value type of a `Field` of `Kind`. */
type FieldValueOf<Kind extends FieldInputType> = FieldProps extends infer Props
  ? Props extends { inputType: infer Type; value?: infer Bound }
    ? Kind extends Type
      ? Bound
      : never
    : never
  : never;

/** Tells whether a field of `Kind` binds a remote value of type `Value`. */
type Fits<Kind extends FieldInputType, Value> = Kind extends "custom"
  ? true
  : [KitTypeOf<Kind, Value>] extends [never]
    ? false
    : [KitTypeOf<Kind, Value>] extends [RemoteFormFieldType<Value>]
      ? [BoundValue<Kind, Value>] extends [NonNullable<FieldValueOf<Kind>>]
        ? true
        : false
      : false;

/**
 * The `Field` `inputType`s that bind a remote value of type `Value`: the
 * SvelteKit type each posts as takes the value, and the field binds it.
 */
export type FittingInputType<Value> = {
  [Kind in FieldInputType]: Fits<Kind, Value> extends true ? Kind : never;
}[FieldInputType];

/** Whether a remote field value type supports a `defaultValue` option. */
type SupportsDefaultValue<Value> = [Value] extends [
  File | readonly File[] | KitImageValue,
]
  ? false
  : true;

/** Optional `defaultValue` setting for field values that support one. */
type DefaultValueOption<Value> =
  SupportsDefaultValue<Value> extends true
    ? {
        /**
         * Initial and HTML reset value for the field, passed through to
         * SvelteKit's `.as(type, value)`.
         */
        defaultValue?: Value;
      }
    : unknown;

/**
 * The options `bindRemoteField` accepts: the SvelteKit type of a custom field,
 * `multiple` for a kind that holds an array, and an optional `defaultValue`
 * for non-file fields.
 */
export type RemoteFieldOptions<
  Kind extends FieldInputType,
  Value,
> = Kind extends "custom"
  ? [
      options: {
        /** The SvelteKit type the custom control posts as. */
        type: RemoteFormFieldType<Value>;
        /** Is the value an array of checkbox values. */
        multiple?: true;
      } & DefaultValueOption<Value>,
    ]
  : [Value] extends [readonly unknown[]]
    ? [
        options: {
          /** The value is an array. */
          multiple: true;
        } & DefaultValueOption<Value>,
      ]
    : SupportsDefaultValue<Value> extends true
      ? [options?: DefaultValueOption<Value>]
      : [];

/** The prop that makes a `Field` of `Kind` hold several values. */
type MultipleProp<Kind extends FieldInputType> = Kind extends
  | "select"
  | "file"
  | "combobox"
  ? { readonly multiple: true }
  : Kind extends MultipleInputType
    ? { readonly isMultiple: true }
    : unknown;

/** The `inputType`s whose control accepts a native `defaultValue` attribute. */
type NativeDefaultValueKind =
  | "text"
  | "email"
  | "tel"
  | "url"
  | "password"
  | "number"
  | "range"
  | "date"
  | "time"
  | "datetime"
  | "textarea"
  | "phone";

/** The native default prop a `Field` of `Kind` forwards for HTML reset. */
type DefaultProp<Kind extends FieldInputType, Value> = Kind extends
  | "checkbox"
  | "switch"
  ? { readonly defaultChecked?: boolean }
  : Kind extends NativeDefaultValueKind
    ? { readonly defaultValue?: Value }
    : Kind extends "custom"
      ? Value extends boolean
        ? { readonly defaultChecked?: boolean }
        : Value extends string | number
          ? { readonly defaultValue?: Value }
          : unknown
      : unknown;

/**
 * A remote form field's state, to spread onto a `Field`: its `inputType`, the
 * name SvelteKit decodes, the bound value, the first issue's message, and any
 * native `defaultValue` or `defaultChecked` prop when `defaultValue` is given.
 */
export type RemoteFieldBinding<Kind extends FieldInputType, Value> = {
  /** The field kind `Field` routes on. */
  readonly inputType: Kind;
  /** The posted name, with SvelteKit's type prefix and array suffix. */
  readonly name: string;
  /** The field's value. Writing it sets the remote form's value. */
  value: BoundValue<Kind, Value> | undefined;
  /** The first validation issue's message, if any. */
  readonly error: string | undefined;
} & ([Value] extends [readonly unknown[]] ? MultipleProp<Kind> : unknown) &
  DefaultProp<Kind, Value>;

/**
 * A SvelteKit remote form that takes input, as `bindRemoteForm` reads it.
 * Structural copy compatible with both SvelteKit 2 (`@sveltejs/kit`) and
 * SvelteKit 3 (`$app/server`).
 */
export type RemoteFormOf<Input extends FormValues = FormValues> = {
  readonly fields: {
    /** Returns the form's current values. */
    value(): Input;
    /** Replaces the form's values. */
    set(input: never): unknown;
    /** Returns form-level validation issues, if any. */
    issues(): RemoteFormIssue[] | undefined;
  };
};
