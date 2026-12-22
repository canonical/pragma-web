import type { RemoteFormInput, RemoteFormIssue } from "@sveltejs/kit";
import { type FormOwner, splitPath } from "../owner/index.js";
import type { RemoteFormOf } from "./types.js";

/** A node of a remote form's field proxy, as far as the owner reads it. */
type FieldNode = {
  value(): unknown;
  set(value: unknown): unknown;
  issues(): RemoteFormIssue[] | undefined;
} & Record<string, unknown>;

/**
 * Makes a SvelteKit remote form a form owner, for a `Form` or `bindField`:
 *
 * ```svelte
 * <Form {...save} owner={bindRemoteForm(save)}>
 * ```
 *
 * `values` are the remote form's values; a field reads and writes its value
 * at its path through the remote form's field, and shows its first issue's
 * message. A name may be the posted one: SvelteKit's `n:`, `b:` and `i:`
 * prefixes, `[]` array suffix and `/<id>` form-id suffix are dropped to find
 * the field, so any field can take its name from `.as(type).name` and still
 * post its type and form binding.
 * The owner has no `submit`: the remote form handles the submit and its
 * validation, and marks a field touched when its control changes.
 * @note Pure: reads and writes the remote form.
 */
export default function bindRemoteForm<Input extends RemoteFormInput>(
  form: RemoteFormOf<Input>,
): FormOwner<Input> {
  const root = form.fields as unknown as FieldNode;
  const readField = (name: string) =>
    splitPath(
      name
        .replace(/\/.*$/, "")
        .replace(/\[\]$/, "")
        .replace(/^[nbi]:/, ""),
    ).reduce((node, segment) => node[segment] as FieldNode, root);
  return {
    get values() {
      return (root.value() ?? {}) as Input;
    },
    getValue: (name) => readField(name).value() as never,
    setValue: (name, value) => {
      readField(name).set(value);
    },
    getError: (name) => readField(name).issues()?.at(0)?.message,
  };
}
