import { SvelteMap } from "svelte/reactivity";
import readOwnerValue from "./readOwnerValue.js";
import runLatest from "./runLatest.js";
import splitPath from "./splitPath.js";
import type {
  FieldValidator,
  FormValues,
  Path,
  PathValue,
  ResettableOwner,
  ValidatedOwner,
} from "./types.js";

type Runner = ReturnType<typeof runLatest<unknown, string | undefined>>;

/**
 * Writes a field name in one form, its segments joined with `.`, so a check
 * for `contacts.0.email` matches the field `contacts[0].email`.
 */
const normalizeName = (name: string) => splitPath(name).join(".");

/**
 * Adds asynchronous field checks to an owner, such as a server lookup. Every
 * write to a checked field starts its check; the field keeps its previous
 * message until the check settles. Only the latest check of a field counts,
 * and `reset` cancels them all. A check that fails (for example offline)
 * keeps the previous message, as React's `addRESTValidation` does. The
 * checks' messages come before the owner's own errors, and a submit with a
 * message showing is stopped before it reaches the owner. A submit does not
 * wait for running checks: call `validate()` for that.
 * @note Pure: the returned owner holds the checks' messages and runs.
 */
export default function createValidatedBinding<Values extends FormValues>(
  owner: ResettableOwner<Values>,
  validators: {
    [Name in Path<Values>]?: FieldValidator<PathValue<Values, Name>>;
  },
): ValidatedOwner<Values> {
  const messages = new SvelteMap<string, string>();
  const pending = new Map<string, Promise<void>>();
  const runners = new Map<string, Runner>(
    Object.entries(validators).map(([name, validator]) => [
      normalizeName(name),
      runLatest(validator as FieldValidator<unknown>),
    ]),
  );

  /** Checks the field's new value; its message changes when the check is done. */
  function startValidation(fieldName: string, value: unknown): void {
    const name = normalizeName(fieldName);
    const runner = runners.get(name);
    if (!runner) return;
    const run = runner.run(value).then((outcome) => {
      if (outcome.status === "done") {
        if (outcome.value === undefined) messages.delete(name);
        else messages.set(name, outcome.value);
      }
      if (pending.get(name) === run) pending.delete(name);
    });
    pending.set(name, run);
  }

  const getError = (name: Path<Values>) =>
    messages.get(normalizeName(name)) ?? owner.getError?.(name);

  return {
    get values() {
      return owner.values;
    },
    getValue: owner.getValue?.bind(owner),
    setValue(name, value) {
      owner.setValue(name, value);
      startValidation(name, value);
    },
    getError,
    blur: owner.blur?.bind(owner),
    submit(event) {
      if (messages.size > 0) event.preventDefault();
      else owner.submit?.(event);
    },
    reset() {
      for (const runner of runners.values()) runner.cancel();
      pending.clear();
      messages.clear();
      owner.reset();
    },
    async validate() {
      for (const name of runners.keys())
        startValidation(name, readOwnerValue(owner, name as Path<Values>));
      while (pending.size > 0) await Promise.all(pending.values());
      return [...runners.keys()].every(
        (name) => getError(name as Path<Values>) === undefined,
      );
    },
  };
}
