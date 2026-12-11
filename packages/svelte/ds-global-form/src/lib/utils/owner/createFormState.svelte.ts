import { tick } from "svelte";
import getPath from "./getPath.js";
import normalizePath from "./normalizePath.js";
import setPath from "./setPath.js";
import type {
  FormErrors,
  FormState,
  FormStateOptions,
  FormValues,
  Path,
  PathValue,
} from "./types.js";

/** Tells whether `key` is the field `name` or a field inside it. */
const isWithin = (key: string, name: string) =>
  key === name || key.startsWith(`${name}.`);

/**
 * Joins the fields two validations update: `undefined` stands for every
 * field.
 */
const joinScopes = (
  first: readonly string[] | undefined,
  second: readonly string[] | undefined,
) => (first && second ? [...first, ...second] : undefined);

/**
 * Moves a key under the array `prefix` (as `contacts.`) to its item's new
 * index, as `contacts.2.email` to `contacts.1.email`. Returns `undefined` for
 * an item that is gone, and any other key as it is.
 */
function moveItemKey(
  key: string,
  prefix: string,
  toIndex: (index: number) => number | undefined,
): string | undefined {
  if (!key.startsWith(prefix)) return key;
  const [segment, ...rest] = key.slice(prefix.length).split(".");
  if (!/^\d+$/.test(String(segment))) return key;
  const index = toIndex(Number(segment));
  return index === undefined ? undefined : [prefix + index, ...rest].join(".");
}

/** Focuses the first invalid control of `form`, once its error state renders. */
function focusFirstInvalid(form: HTMLFormElement): void {
  void tick().then(() =>
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
  );
}

/**
 * Builds a minimal form owner on `$state`: values, errors and touched fields,
 * validated by one `validate` function at the time `mode` says, as
 * react-hook-form's `useForm`. Names reach into nested values, as
 * `address.city` or `contacts.0.email` (SvelteKit's `contacts[0].email` too):
 * a write creates the objects along the path, or an array where the next
 * segment is an index, and errors and touched fields are keyed by the path
 * joined with `.`, as `createSchemaValidator` keys its messages. Pass it to a `Form`:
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
 * a field is validated again on its every change.
 *
 * `validate` may return a promise, as react-hook-form's asynchronous resolvers
 * do. Only the latest validation counts, and `reset` cancels it. A submit that
 * meets one is stopped, since a submit event can only be stopped at once; when
 * the validation settles, a valid form calls `onSubmit`, or is submitted again
 * with the same submitter so it posts (and SvelteKit's `enhance` sees it), and
 * an invalid one focuses its first invalid control. A validation that throws
 * keeps the messages as they are and drops the waiting submit.
 *
 * A field array (`bindFieldArray`) moves the errors and touched fields under
 * its array with the items, through `reindex`, without validating.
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
        .map(([name, message]) => [normalizePath(name), message]),
    ),
  );
  const touched = $state<Record<string, true>>({});
  let isSubmitted = $state(false);
  let isSubmitting = $state(false);
  let isValidating = $state(false);
  /** Counts the validations started, so a settling one knows if it is the latest. */
  let latestRun = 0;
  /** The fields the running validation updates when it settles. */
  let pendingScope: readonly string[] | undefined = [];
  /** The submit waiting for the running validation. */
  let pendingSubmit:
    | { form: HTMLFormElement; submitter: HTMLElement | null }
    | undefined;
  /** Is the form being submitted again after its validation passed. */
  let isApproved = false;

  /**
   * Updates the messages within `scope`, or of every field, from a
   * validation's result. Returns whether the whole form is valid.
   */
  function applyErrors(
    result: FormErrors<Values>,
    scope: readonly string[] | undefined,
  ): boolean {
    const found = Object.entries(result)
      .filter((entry): entry is [string, string] => entry[1] !== undefined)
      .map(([name, message]) => [normalizePath(name), message] as const);
    const isAffected = (key: string) =>
      !scope || scope.some((name) => isWithin(key, name));
    for (const key of Object.keys(errors))
      if (isAffected(key)) delete errors[key];
    for (const [key, message] of found)
      if (isAffected(key)) errors[key] = message;
    isValidating = false;
    return found.length === 0;
  }

  /**
   * Validates the form and updates the messages within `names`, or of every
   * field. A validation that supersedes a running one also updates the fields
   * that one would have. Returns whether the whole form is valid, or
   * `undefined` while an asynchronous validation runs; the submit waiting for
   * it completes when it settles.
   */
  function runValidation(names?: readonly string[]): boolean | undefined {
    const scope = isValidating ? joinScopes(pendingScope, names) : names;
    const run = ++latestRun;
    const result = validate?.($state.snapshot(values) as Values) ?? {};
    if (!(result instanceof Promise)) {
      const isValid = applyErrors(result, scope);
      completeSubmit(isValid);
      return isValid;
    }
    isValidating = true;
    pendingScope = scope;
    void result.then(
      (resolved) => {
        if (run === latestRun) completeSubmit(applyErrors(resolved, scope));
      },
      () => {
        if (run !== latestRun) return;
        isValidating = false;
        pendingSubmit = undefined;
      },
    );
    return undefined;
  }

  /** Calls `handleSubmit` with the values, tracking a promise it returns. */
  function callOnSubmit(
    handleSubmit: NonNullable<FormStateOptions<Values>["onSubmit"]>,
  ): void {
    const done = handleSubmit($state.snapshot(values) as Values);
    if (!(done instanceof Promise)) return;
    isSubmitting = true;
    void done.finally(() => {
      isSubmitting = false;
    });
  }

  /**
   * Completes the submit waiting for a validation, if any: focuses the first
   * invalid control, calls `onSubmit`, or submits the form again, which this
   * owner lets through.
   */
  function completeSubmit(isValid: boolean): void {
    const waiting = pendingSubmit;
    if (!waiting) return;
    pendingSubmit = undefined;
    if (!isValid) focusFirstInvalid(waiting.form);
    else if (onSubmit) callOnSubmit(onSubmit);
    else {
      isApproved = true;
      try {
        waiting.form.requestSubmit(waiting.submitter);
      } finally {
        isApproved = false;
      }
    }
  }

  /** Moves the keys of a `$state` record under the array `prefix` with its items. */
  function moveItemKeys(
    record: Record<string, unknown>,
    prefix: string,
    toIndex: (index: number) => number | undefined,
  ): void {
    const entries = Object.entries(record);
    clear(record);
    for (const [key, entry] of entries) {
      const moved = moveItemKey(key, prefix, toIndex);
      if (moved !== undefined) record[moved] = entry;
    }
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
    get isValidating() {
      return isValidating;
    },
    getValue: <Name extends Path<Values>>(name: Name) =>
      getPath(values, name) as PathValue<Values, Name> | undefined,
    setValue(name, value) {
      const key = normalizePath(name);
      setPath(values, key, value);
      if (
        isSubmitted ||
        mode === "onChange" ||
        (mode === "onTouched" && touched[key])
      )
        runValidation([key]);
    },
    getError: (name) => errors[normalizePath(name)],
    blur(name) {
      const key = normalizePath(name);
      touched[key] = true;
      if (mode === "onBlur" || mode === "onTouched") runValidation([key]);
    },
    reindex(name, toIndex) {
      const prefix = `${normalizePath(name)}.`;
      moveItemKeys(errors, prefix, toIndex);
      moveItemKeys(touched, prefix, toIndex);
      if (!isValidating) return;
      // The running validation read the items at their old places: start it
      // again on the fields it was updating, at their new places.
      pendingScope = pendingScope?.flatMap(
        (key) => moveItemKey(key, prefix, toIndex) ?? [],
      );
      runValidation([]);
    },
    reset() {
      latestRun++;
      isValidating = false;
      pendingSubmit = undefined;
      clear(values);
      Object.assign(values, defaultValues);
      clear(errors);
      clear(touched);
      isSubmitted = false;
    },
    submit(event) {
      isSubmitted = true;
      if (isApproved) {
        isApproved = false;
        return;
      }
      const form = event.currentTarget as HTMLFormElement;
      pendingSubmit = undefined;
      const isValid = runValidation();
      if (isValid === undefined) {
        event.preventDefault();
        pendingSubmit = { form, submitter: event.submitter };
        return;
      }
      if (!isValid) {
        event.preventDefault();
        focusFirstInvalid(form);
        return;
      }
      if (!onSubmit) return;
      event.preventDefault();
      callOnSubmit(onSubmit);
    },
  };
}
