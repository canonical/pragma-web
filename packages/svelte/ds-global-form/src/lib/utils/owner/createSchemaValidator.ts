import type {
  FormErrors,
  FormValues,
  StandardSchema,
  StandardSchemaIssue,
  StandardSchemaResult,
} from "./types.js";

/** Joins an issue's path with `.`, as `address.city` or `contacts.0.email`. */
function readIssueName({ path = [] }: StandardSchemaIssue): string {
  return path
    .map((segment) =>
      String(typeof segment === "object" ? segment.key : segment),
    )
    .join(".");
}

/** Keys each issue's message by its name; the first message for a name wins. */
function readErrors<Values extends FormValues>(
  result: StandardSchemaResult<unknown>,
): FormErrors<Values> {
  const errors: Record<string, string> = {};
  for (const issue of result.issues ?? [])
    errors[readIssueName(issue)] ??= issue.message;
  return errors as FormErrors<Values>;
}

/**
 * Turns a Standard Schema, such as a Zod, Valibot or ArkType schema, into the
 * `validate` function of `createFormState`, as react-hook-form's resolvers
 * do. The values are inferred from the schema's input type:
 *
 * ```ts
 * createFormState({ validate: createSchemaValidator(schema), defaultValues });
 * ```
 *
 * Each message is keyed by its issue's path joined with `.`, and the first
 * message for a path wins. An issue without a path is keyed by `""`, which no
 * field shows: give a whole-form refinement a `path` to show it on a field.
 *
 * A schema that validates asynchronously, such as a Zod schema with an
 * `async` refinement, returns a promise of the messages, which
 * `createFormState` waits for; a synchronous schema returns them at once.
 * @note Pure: the returned function only reads the schema.
 */
export default function createSchemaValidator<Values extends FormValues>(
  schema: StandardSchema<Values, unknown>,
): (
  values: Readonly<Values>,
) => FormErrors<Values> | Promise<FormErrors<Values>> {
  return (values) => {
    const result = schema["~standard"].validate(values);
    return result instanceof Promise
      ? result.then(readErrors<Values>)
      : readErrors<Values>(result);
  };
}
