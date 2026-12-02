/** The functions of SvelteKit's form module that a remote form's fields use. */
export type KitFormUtils = {
  create_field_proxy(
    target: object,
    getInput: () => unknown,
    setInput: (path: (string | number)[], value: unknown) => void,
    getIssues: () => Record<string, unknown[]>,
  ): unknown;
  deep_set(object: object, keys: string[], value: unknown): void;
  flatten_issues(issues: unknown[]): Record<string, unknown[]>;
  normalize_issue(issue: unknown): unknown;
};

// SvelteKit builds a remote form's `fields` with this module, which its
// package does not export: it is loaded by path, so the tests check the names
// and values SvelteKit itself gives, without a SvelteKit app or server.
const formUtilsPath =
  "../../node_modules/@sveltejs/kit/src/runtime/form-utils.js";
const kit: KitFormUtils = await import(/* @vite-ignore */ formUtilsPath);

export default kit;
