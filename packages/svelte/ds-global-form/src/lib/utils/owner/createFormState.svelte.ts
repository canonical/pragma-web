import { tick } from "svelte";
import getPath from "./getPath.js";
import setPath from "./setPath.js";
import splitPath from "./splitPath.js";
import type {
  FormErrors,
  FormState,
  FormStateOptions,
  FormValues,
  Path,
  PathValue,
} from "./types.js";

/** Joins a field name's segments with `.`, so both path forms find one key. */
const formatKey = (name: string) => splitPath(name).join(".");

/** Tells whether `key` is the field `name` or a field inside it. */
const isWithin = (key: string, name: string) =>
  key === name || key.startsWith(`${name}.`);

/**
 * Builds a minimal form owner on `$state`: values, errors and touched fields,
 * validated by one `validate` function at the time `mode` says, as
 * react-hook-form's `useForm`. Names reach into nested values, as
 * `address.city` or `contacts.0.email` (SvelteKit's `contacts[0].email` too):
 * a write creates the objects along the path, or an array where the next
 * segment is an index, and errors and touched fields are keyed by the path
 * joined with `.`, as `schemaValidate` keys its messages. Pass it to a `Form`:
 *
 * ```svelte
 * <Form owner={createFormState({ defaultValues, validate, onSubmit })}>
 * ```
 *
 * Seed `errors` with messages to show from the start, such as a SvelteKit
 * action's `form.errors` after a post without JavaScript.
 *
 * On submit, every field is validated. An invalid form does not post and its
 * first invalid control is focused. A valid form calls `onSubmit` instead of
 * posting, or posts natively when `onSubmit` is unset. After the first submit,
 * a field is validated again on its every change. Writing a whole branch, as a
 * field array does, also validates again the messages showing inside it, so
 * they follow the moved items.
 * @note Pure: the returned owner holds its own state.
 */
export default function createFormState<Values extends FormValues>({
  defaultValues = {} as Values,
  errors: initialErrors = {},
  validate,
  mode = "onSubmit",
  onSubmit,
}: FormStateOptions<Values> = {}): FormState<Values> {
  const values = $state<Values>({ ...defaultValues });
  const errors = $state<Record<string, string>>(
    Object.fromEntries(
      Object.entries(initialErrors)
        .filter((entry): entry is [string, string] => entry[1] !== undefined)
        .map(([name, message]) => [formatKey(name), message]),
    ),
  );
  const touched = $state<Record<string, true>>({});
  let isSubmitted = $state(false);
  let isSubmitting = $state(false);

  /**
   * Validates the form and updates the messages within `names`, or of every
   * field. Returns whether the whole form is valid.
   */
  function runValidation(names?: readonly string[]): boolean {
    const found = Object.entries(
      validate?.($state.snapshot(values) as Values) ?? {},
    )
      .filter((entry): entry is [string, string] => entry[1] !== undefined)
      .map(([name, message]) => [formatKey(name), message] as const);
    const isAffected = (key: string) =>
      !names || names.some((name) => isWithin(key, name));
    for (const key of Object.keys(errors))
      if (isAffected(key)) delete errors[key];
    for (const [key, message] of found)
      if (isAffected(key)) errors[key] = message;
    return found.length === 0;
  }

  /** Empties a `$state` record in place, so its readers stay subscribed. */
  function clear(record: Record<string, unknown>): void {
    for (const key of Object.keys(record)) delete record[key];
  }

  return {
    get values() {
      return values;
    },
    get errors() {
      return errors as FormErrors<Values>;
    },
    get touched() {
      return touched as Partial<Record<Path<Values>, true>>;
    },
    get isSubmitted() {
      return isSubmitted;
    },
    get isSubmitting() {
      return isSubmitting;
    },
    getValue: <Name extends Path<Values>>(name: Name) =>
      getPath(values, name) as PathValue<Values, Name> | undefined,
    setValue(name, value) {
      const key = formatKey(name);
      setPath(values, key, value);
      const isBranch = typeof value === "object" && value !== null;
      if (
        isSubmitted ||
        mode === "onChange" ||
        (mode === "onTouched" && touched[key]) ||
        (isBranch && Object.keys(errors).some((shown) => isWithin(shown, key)))
      )
        runValidation([key]);
    },
    getError: (name) => errors[formatKey(name)],
    blur(name) {
      const key = formatKey(name);
      touched[key] = true;
      if (mode === "onBlur" || mode === "onTouched") runValidation([key]);
    },
    reset() {
      clear(values);
      Object.assign(values, defaultValues);
      clear(errors);
      clear(touched);
      isSubmitted = false;
    },
    submit(event) {
      isSubmitted = true;
      if (!runValidation()) {
        event.preventDefault();
        const form = event.currentTarget as HTMLFormElement;
        // The error state renders on the next update; focus it then.
        void tick().then(() =>
          form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        );
        return;
      }
      if (!onSubmit) return;
      event.preventDefault();
      const done = onSubmit($state.snapshot(values) as Values);
      if (!(done instanceof Promise)) return;
      isSubmitting = true;
      void done.finally(() => {
        isSubmitting = false;
      });
    },
  };
}
