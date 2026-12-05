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
 * Returns a SvelteKit remote form field's state, to spread onto a `Field`:
 *
 * ```svelte
 * <Field {...bindRemoteField(form.fields.age, "number")} label="Age" />
 * ```
 *
 * `name` is the one SvelteKit's `.as(type)` gives, so it carries the `n:` or
 * `b:` prefix that makes the server decode a number or a boolean, and `[]` for
 * an array. `value` reads and writes the remote form's value, so any control
 * binds, including those that fire no `input` event; a single file is bound
 * as a list of one. `error` is the first issue's message.
 *
 * The `inputType` is one of `Field`'s kinds and must post the field's value
 * type: a number field takes `number`, `range` or `rating`, not `text`, and a
 * `checkbox` binds a boolean, never an array. A kind that can hold several
 * values takes `{ multiple: true }` when the value is an array, and the
 * binding then sets the field's `multiple` or `isMultiple`. A `custom` field
 * names its SvelteKit type: `{ type: "number" }`. A `hidden` field takes its
 * prefix from its current value, so give it one.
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
    | { type?: KitInputType; multiple?: true }
    | undefined;
  const isMultiple = settings?.multiple === true;
  const kitType = (settings?.type ??
    (isMultiple
      ? REMOTE_MULTIPLE_INPUT_TYPES[
          inputType as keyof typeof REMOTE_MULTIPLE_INPUT_TYPES
        ]
      : REMOTE_INPUT_TYPES[inputType])) as KitInputType;
  // SvelteKit needs a value to name some inputs: a checkbox of an array,
  // whose value marks it as one; a radio, which it requires; and a hidden
  // input, whose value's type sets the prefix. The value does not change the
  // name otherwise.
  const readName = () => {
    const probe =
      kitType === "hidden" || kitType === "submit"
        ? (field.value() ?? "")
        : kitType === "radio" || (kitType === "checkbox" && isMultiple)
          ? "on"
          : undefined;
    return (
      field.as as unknown as (type: string, value?: unknown) => { name: string }
    )(kitType, probe).name;
  };
  const isFile = kitType === "file";
  const binding = {
    inputType,
    get name() {
      return readName();
    },
    get value() {
      const value = field.value();
      return (isFile && value !== undefined ? [value] : value) as never;
    },
    set value(next: unknown) {
      field.set((isFile ? (next as File[] | undefined)?.at(0) : next) as never);
    },
    get error() {
      return field.issues()?.at(0)?.message;
    },
  };
  if (!isMultiple || settings?.type !== undefined) return binding as never;
  return Object.defineProperty(
    binding,
    IS_MULTIPLE_KINDS.has(inputType) ? "isMultiple" : "multiple",
    { value: true, enumerable: true },
  ) as never;
}
