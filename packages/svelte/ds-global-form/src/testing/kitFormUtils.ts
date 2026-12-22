import type { Kit3FieldContext, KitFormUtils } from "./types.js";

// Held in a variable so that the type checker does not look for the module's
// declarations, which SvelteKit does not ship for it.
const formUtilsPath =
  "../../node_modules/@sveltejs/kit/src/runtime/form-utils.js";

/**
 * The form module SvelteKit builds a remote form's `fields` with. The package
 * does not export it, so it is loaded by path: the tests then check the names
 * and values SvelteKit itself gives, without a SvelteKit app or server.
 */
const kitFormUtils = (await import(
  /* @vite-ignore */ formUtilsPath
)) as KitFormUtils;

/**
 * Builds a remote form field proxy using either SvelteKit 2's
 * `(target, get, set, issues)` signature or SvelteKit 3's
 * `(context, target, path)` signature.
 */
export function createFieldProxy(
  utils: KitFormUtils,
  options: {
    getInput: () => unknown;
    setInput: (path: (string | number)[], value: unknown) => void;
    getIssues: () => Record<string, unknown[]>;
    formId?: string;
  },
): unknown {
  const { getInput, setInput, getIssues, formId = "test" } = options;
  if (utils.create_field_proxy.length <= 3) {
    return (
      utils.create_field_proxy as (
        context: Kit3FieldContext,
        target?: object,
        path?: (string | number)[],
      ) => unknown
    )(
      {
        form_id: formId,
        get: getInput,
        set: setInput,
        get_issues: getIssues,
        get_touched: () => ({}),
        get_dirty: () => ({}),
      },
      {},
    );
  }
  return (
    utils.create_field_proxy as (
      target: object,
      getInput: () => unknown,
      setInput: (path: (string | number)[], value: unknown) => void,
      getIssues: () => Record<string, unknown[]>,
    ) => unknown
  )({}, getInput, setInput, getIssues);
}

export default kitFormUtils;
