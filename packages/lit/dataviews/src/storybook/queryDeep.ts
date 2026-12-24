import type { BoundFunctions, queries } from "@testing-library/dom";
import { waitFor, within } from "storybook/test";

/** The queries a play function asks of a canvas. */
type Queries = BoundFunctions<typeof queries>;

/** A query's name: its verb, whether it answers every element, and its kind. */
const QUERY = /^(get|query|find)(All)?(By\w+)$/;

/** A container, and every shadow root under it, in tree order. */
const listRoots = (root: ParentNode): ParentNode[] => [
  root,
  ...[...root.querySelectorAll("*")].flatMap((element) =>
    element.shadowRoot === null ? [] : listRoots(element.shadowRoot),
  ),
];

/** Ask every root one of Testing Library's `queryAllBy…`. */
const queryAll = (
  container: HTMLElement,
  name: string,
  args: readonly unknown[],
): HTMLElement[] =>
  listRoots(container).flatMap((root) => {
    // A shadow root takes the queries as an element does: it is a parent of
    // elements, which is all they read.
    const bound = within(root as HTMLElement) as unknown as Record<
      string,
      (...given: readonly unknown[]) => HTMLElement[]
    >;
    return bound[name]?.(...args) ?? [];
  });

/**
 * Testing Library's queries, asked of a canvas and of every shadow root in
 * it: a role query stops at a shadow root, where each element of the binding
 * draws. `getBy…` and `queryBy…` answer one element, `…AllBy…` every one, and
 * `findBy…` waits. Story-only.
 *
 * @param container - The story's canvas, or any element in it.
 * @returns The queries.
 */
export default function queryDeep(container: HTMLElement): Queries {
  const ask = (
    [, verb = "", all = "", by = ""]: readonly string[],
    args: readonly unknown[],
  ): unknown => {
    const read = (): unknown => {
      const found = queryAll(container, `queryAll${by}`, args);
      if (all !== "") {
        if (found.length === 0 && verb !== "query") {
          throw new Error(`no element ${by} ${JSON.stringify(args)}`);
        }
        return found;
      }
      if (found.length > 1 || (found.length === 0 && verb !== "query")) {
        throw new Error(
          `${found.length} elements ${by} ${JSON.stringify(args)}, wanted one`,
        );
      }
      return found.at(0) ?? null;
    };
    return verb === "find" ? waitFor(read) : read();
  };
  return new Proxy({} as Queries, {
    get: (_queries, name) => {
      const query = QUERY.exec(String(name));
      // Anything else is no query: an awaited value is asked for `then`.
      return query === null
        ? undefined
        : (...args: readonly unknown[]) => ask(query, args);
    },
  });
}
