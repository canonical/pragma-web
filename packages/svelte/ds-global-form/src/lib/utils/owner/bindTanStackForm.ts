import createBinding from "./createBinding.js";
import splitPath from "./splitPath.js";
import type {
  FormValues,
  PathValue,
  ResettableOwner,
  TanStackFormApi,
} from "./types.js";

/** A TanStack field meta, as far as the errors go. */
type FieldMeta = { readonly errors?: readonly unknown[] } | undefined;

/**
 * Writes a field name as TanStack Form keys its fields and errors: an index
 * in brackets, as `contacts[0].email`, whichever path form it is given.
 */
const formatTanStackName = (name: string) =>
  splitPath(name)
    .map((segment, index) =>
      /^\d+$/.test(segment)
        ? `[${segment}]`
        : index === 0
          ? segment
          : `.${segment}`,
    )
    .join("") as never;

/** Returns the message of a TanStack error: a schema issue or a string. */
const readMessage = (error: unknown) =>
  typeof error === "string"
    ? error
    : (error as { message?: string } | undefined)?.message;

/**
 * Makes a TanStack Form instance a form owner, for a `Form` or `bindField`:
 *
 * ```svelte
 * <Form owner={bindTanStackForm(form)}>
 * ```
 *
 * Values, including nested ones, are read with TanStack's own path read and
 * written with `setFieldValue`. A field shows its first error: the `message`
 * of a schema issue, or a validator's string. Leaving a field marks it
 * blurred and runs the `onBlur` validators. A submit runs `handleSubmit`,
 * which validates and calls the form's `onSubmit`, instead of posting, and
 * `reset` resets the form. TanStack keys an index in brackets
 * (`contacts[0].email`); either path form may name a field.
 * @note Pure: subscribes to the form only while an effect reads the owner.
 */
export default function bindTanStackForm<Values extends FormValues>(
  form: TanStackFormApi<Values>,
): ResettableOwner<Values> {
  const owner = createBinding<Values>({
    getValues: () => form.state.values,
    getValue: <Name extends string>(name: Name) =>
      form.getFieldValue(formatTanStackName(name)) as never as PathValue<
        Values,
        Name
      >,
    setValue: (name, value) =>
      form.setFieldValue(formatTanStackName(name), (() => value) as never),
    subscribe: (notify) => form.store.subscribe(notify).unsubscribe,
    getError: (name) =>
      readMessage(
        (form.getFieldMeta(formatTanStackName(name)) as FieldMeta)?.errors?.at(
          0,
        ),
      ),
    blur: (name) => {
      const field = formatTanStackName(name);
      form.setFieldMeta(field, ((meta: object) => ({
        ...meta,
        isBlurred: true,
      })) as never);
      void form.validateField(field, "blur");
    },
    submit: (event) => {
      event.preventDefault();
      void form.handleSubmit();
    },
  });
  return {
    get values() {
      return owner.values;
    },
    getValue: owner.getValue,
    setValue: owner.setValue,
    getError: owner.getError,
    blur: owner.blur,
    submit: owner.submit,
    reset: () => form.reset(),
  };
}
