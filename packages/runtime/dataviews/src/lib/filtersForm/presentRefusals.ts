import type { ResolvedLabels } from "../labels/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type { QueryIssue } from "../result/index.js";
import { isNarrowingIssue, QUERY_KEYS } from "../wire/index.js";
import { GROUP_ID } from "./constants.js";
import type { FiltersAct, FiltersState } from "./types.js";

/** What the refused parameters of a link are presented from. */
type RefusalsScene = {
  readonly issues: readonly QueryIssue[];
  /** The parameters the address carries now. */
  readonly params: URLSearchParams;
  readonly spellHref: ((params: URLSearchParams) => string) | undefined;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  readonly isScripted: boolean;
};

/** What a refused parameter is called: its field, or its control's words. */
const nameParameter = (
  { field, parameter }: QueryIssue,
  { params, messages, names }: RefusalsScene,
): string => {
  if (field !== null) return names.readFieldLabel(field);
  switch (parameter) {
    case QUERY_KEYS.search:
      return messages.search;
    case QUERY_KEYS.sort:
      return messages.sortPanel;
    case QUERY_KEYS.page:
    case QUERY_KEYS.cursor:
      return messages.page;
    case QUERY_KEYS.size:
      return messages.rowsPerPage({ noun: names.noun });
    default: {
      // A grouping reads as the fields the link grouped by.
      const grouped = params.getAll(QUERY_KEYS.group);
      return grouped.length === 0
        ? messages.grouping
        : grouped.map((name) => names.readFieldLabel(name)).join(", ");
    }
  }
};

/** The address less one parameter, or null where nothing spells it. */
const spellWithout = (
  { params, spellHref, isScripted }: RefusalsScene,
  parameter: string,
): string | null => {
  if (isScripted || spellHref === undefined) return null;
  const rest = new URLSearchParams(params);
  rest.delete(parameter);
  return spellHref(rest);
};

/**
 * What a followed link asked for and did not get, each with its reason. One
 * that holds the query back has a Clear while the address carries it, and
 * hands focus to the next Clear, the one before, or the group. Pure.
 *
 * @param scene - The refused parameters, the address and the words.
 * @returns The refusals, and what each Clear does.
 */
export default function presentRefusals(scene: RefusalsScene): {
  readonly refusals: FiltersState["refusals"];
  readonly acts: readonly FiltersAct[];
} {
  const { issues, params, messages } = scene;
  const refusals = issues.map((issue) => {
    const { parameter, code, reason } = issue;
    const id = JSON.stringify([parameter, code, reason]);
    const name = nameParameter(issue, scene);
    return {
      parameter,
      shown: {
        id,
        text: messages.clauseRefused({ name, reason }),
        clear:
          isNarrowingIssue(issue) && params.has(parameter)
            ? {
                id: `${id}:clear`,
                label: messages.clearFilter(name),
                href: spellWithout(scene, parameter),
              }
            : null,
      },
    };
  });
  const clears = refusals.flatMap(({ parameter, shown: { clear } }) =>
    clear === null ? [] : [{ id: clear.id, parameter }],
  );
  return {
    refusals: refusals.map(({ shown }) => shown),
    acts: clears.map(({ id, parameter }, at) => ({
      id,
      kind: "forget",
      parameter,
      focus: (clears.at(at + 1) ?? clears.slice(0, at).at(-1))?.id ?? GROUP_ID,
    })),
  };
}
