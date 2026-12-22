import type { FormValues } from "../lib/utils/index.js";
import kit, { createFieldProxy } from "./kitFormUtils.js";
import type { RemoteFormFields } from "./types.js";

/** A remote form's issue, as a schema or `invalid` reports it. */
type Issue = { message: string; path: (string | number)[] };

/**
 * Creates the `fields` of a SvelteKit remote form over `$state` input, with
 * SvelteKit's own field proxy: what a page gets from `form(...)` in the
 * browser, without the submission.
 */
export default function createRemoteForm<Input extends FormValues>(
  initial: Input,
  onSet?: (path: (string | number)[], value: unknown) => void,
) {
  let input = $state<Record<string, unknown>>(initial);
  let issues = $state<Issue[]>([]);
  const fields = createFieldProxy(kit, {
    getInput: () => input,
    setInput: (path, value) => {
      onSet?.(path, value);
      if (path.length === 0) input = value as Record<string, unknown>;
      else kit.deep_set(input, path.map(String), value);
    },
    getIssues: () =>
      kit.flatten_issues(issues.map((issue) => kit.normalize_issue(issue))),
  }) as RemoteFormFields<Input>;
  return {
    fields,
    /** Replaces the form's issues, as a failed validation does. */
    setIssues(next: Issue[]) {
      issues = next;
    },
  };
}
