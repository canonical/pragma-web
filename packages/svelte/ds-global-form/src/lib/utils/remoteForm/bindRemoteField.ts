import {
  REMOTE_INPUT_TYPES,
  REMOTE_MULTIPLE_INPUT_TYPES,
} from "./constants.js";
import type {
  FittingInputType,
  KitInputType,
  RemoteField,
  RemoteFieldBinding,
  RemoteFieldOptions,
  RemoteValueOf,
} from "./types.js";

/** The `inputType`s whose multiple prop is `isMultiple` rather than `multiple`. */
const IS_MULTIPLE_KINDS: ReadonlySet<string> = new Set([
  "choices",
  "rich-choices",
  "combobox",
]);

/**
 * The `inputType`s that map to a SvelteKit input with `defaultValue` but whose
 * own component props do not forward a native `defaultValue` attribute.
 */
const NO_NATIVE_DEFAULT_KINDS: ReadonlySet<string> = new Set([
  "color",
  "rating",
]);

/**
 * Returns a SvelteKit remote form field's state, to spread onto a `Field`:
 *
 * ```svelte
 * <Field {...bindRemoteField(form.fields.age, "number", { defaultValue: 36 })} label="Age" />
 * ```
 *
 * `name` is the one SvelteKit's `.as(type)` gives, so it carries the `n:` or
 * `b:` prefix that makes the server decode a number or a boolean, and `[]` for
 * an array. `value` reads and writes the remote form's value, falling back to
 * `defaultValue` while the field is unset, so any control binds, including
 * those that fire no `input` event; a single file is bound as a list of one.
 * `error` is the first issue's message.
 *
 * When `defaultValue` is provided, it is passed to `.as(type, defaultValue)`
 * so HTML form reset restores it (`defaultValue` on text/number/date/range
 * controls, `defaultChecked` on `checkbox` and `switch`), and a `hidden` field
 * gets its typed prefix before `fields.set()` is called.
 *
 * The `inputType` is one of `Field`'s kinds and must post the field's value
 * type: a number field takes `number`, `range` or `rating`, not `text`, and a
 * `checkbox` binds a boolean, never an array. A kind that can hold several
 * values takes `{ multiple: true }` when the value is an array, and the
 * binding then sets the field's `multiple` or `isMultiple`. A `custom` field
 * names its SvelteKit type: `{ type: "number" }`.
 * @note Pure: the properties are getters and a setter over the field.
 */
export default function bindRemoteField<
  Field extends RemoteField,
  Kind extends FittingInputType<RemoteValueOf<Field>>,
>(
  field: Field,
  inputType: Kind,
  ...[options]: RemoteFieldOptions<Kind, RemoteValueOf<Field>>
): RemoteFieldBinding<Kind, RemoteValueOf<Field>> {
  const settings = options as
    | { type?: KitInputType; multiple?: true; defaultValue?: unknown }
    | undefined;
  const isMultiple = settings?.multiple === true;
  const defaultValue = settings?.defaultValue;
  const kitType = (settings?.type ??
    (isMultiple
      ? REMOTE_MULTIPLE_INPUT_TYPES[
          inputType as keyof typeof REMOTE_MULTIPLE_INPUT_TYPES
        ]
      : REMOTE_INPUT_TYPES[inputType])) as KitInputType;
  // SvelteKit needs a value to name some inputs: a checkbox of an array,
  // whose value marks it as one; a radio, which it requires; and a hidden
  // input, whose value's type sets the prefix. Passing defaultValue to `.as()`
  // also supplies the native defaultValue/defaultChecked that HTML reset uses.
  const readAsProps = () => {
    const probe =
      kitType === "hidden" || kitType === "submit"
        ? (field.value() ?? defaultValue ?? "")
        : kitType === "radio" || (kitType === "checkbox" && isMultiple)
          ? "on"
          : defaultValue;
    return (
      field.as as unknown as (
        type: string,
        value?: unknown,
      ) => { name: string; defaultValue?: unknown; defaultChecked?: boolean }
    )(kitType, probe);
  };
  const isFile = kitType === "file";
  const binding: Record<string, unknown> = {
    inputType,
    get name() {
      return readAsProps().name;
    },
    get value() {
      const value = field.value();
      const resolved = value !== undefined ? value : defaultValue;
      return isFile && resolved !== undefined ? [resolved] : resolved;
    },
    set value(next: unknown) {
      field.set((isFile ? (next as File[] | undefined)?.at(0) : next) as never);
    },
    get error() {
      return field.issues()?.at(0)?.message;
    },
  };
  if (defaultValue !== undefined && !NO_NATIVE_DEFAULT_KINDS.has(inputType)) {
    const asProps = readAsProps();
    if (asProps.defaultChecked !== undefined) {
      binding.defaultChecked = asProps.defaultChecked;
    } else if (asProps.defaultValue !== undefined) {
      binding.defaultValue = asProps.defaultValue;
    }
  }
  if (isMultiple && settings?.type === undefined) {
    binding[IS_MULTIPLE_KINDS.has(inputType) ? "isMultiple" : "multiple"] =
      true;
  }
  return binding as never;
}
